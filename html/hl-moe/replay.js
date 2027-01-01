const parts = ["Update", "Forecast", "Keep", "Upload", "Prefetch"]
const count = new Intl.NumberFormat("en-US")
const recall = row => 100 * row.predicted / row.forecast_demand
const metrics = [
  ["Size (bytes)", record => record.bytes],
  ["Cache hits", (_, row) => row.hits],
  ["Demand loads", (_, row) => row.admissions],
  ["Prefetches", (_, row) => row.prefetched],
  ["Used next layer", (_, row) => row.useful],
  ["Forecast recall", (_, row) => recall(row), "points"],
  ["Cost (ticks)", (_, row) => row.charged, "percent"]
]

function drawPolicy(record, index) {
  const button = document.createElement("button")
  const name = index === 74 ? "Simplified policy" : "Generation " + (index + 1)
  button.type = "button"
  button.title = name + ", " + record.bytes + " bytes"
  button.setAttribute("aria-label", button.title)
  button.setAttribute("aria-pressed", "false")
  button.tabIndex = -1

  // Each expression starts with a one-byte length, followed by its instructions.
  let offset = 0
  for (const part of parts) {
    const size = parseInt(record.code.slice(offset, offset + 2), 16) + 1
    const segment = document.createElement("span")
    segment.className = part.toLowerCase()
    segment.style.height = size + "%"
    button.append(segment)
    offset += size * 2
  }
  return button
}

function displayChange(before, after, unit) {
  if (before === after) return "—"
  const difference = after - before
  const sign = difference < 0 ? "−" : "+"
  if (unit === "percent") return sign + Math.abs(100 * difference / before).toFixed(2) + "%"
  if (unit === "points") return sign + Math.abs(difference).toFixed(2) + " pp"
  return sign + count.format(Math.abs(difference))
}

function compareExpressions(code, previous, current) {
  code.replaceChildren()
  const edited = previous && current.changed.length > 0
  code.closest("details").querySelector("summary").textContent =
    edited ? "Compare changed expressions" : previous ? "View unchanged program" : "View program"
  for (const part of parts) {
    const key = part.toLowerCase()
    if (edited && !current.changed.includes(key)) continue
    const after = current.trees[key].replaceAll(",", ", ")
    const heading = document.createElement("strong")
    heading.textContent = part
    code.append(heading)
    if (edited) {
      const removed = document.createElement("del")
      removed.textContent = "− " + previous.trees[key].replaceAll(",", ", ")
      const added = document.createElement("ins")
      added.textContent = "+ " + after
      code.append(removed, added)
    } else {
      code.append(after)
    }
  }
}

const visibility = new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle("in-view", entry.isIntersecting)
})

class PolicyReplay extends HTMLElement {
  connectedCallback() {
    visibility.observe(this)
    if (!this.querySelector(".comparison").hidden) return
    fetch(this.dataset.src)
      .then(response => {
        if (!response.ok) throw new Error("Replay data unavailable (" + response.status + ")")
        return response.json()
      })
      .then(records => this.render(records))
      .catch(error => console.error("Showing the static policy chart", error))
  }

  disconnectedCallback() {
    visibility.unobserve(this)
  }

  render(records) {
    const plot = this.querySelector(".policies")
    const labels = this.querySelector(".generations")
    const series = this.querySelector(".series")
    const capacity = this.querySelector("select")
    const table = this.querySelector("tbody")
    const before = this.querySelector("[data-before]")
    const after = this.querySelector("[data-after]")
    const code = this.querySelector("details code")
    const bars = records.map(drawPolicy)
    plot.replaceChildren(...bars)
    for (const part of parts) {
      const label = document.createElement("span")
      label.className = part.toLowerCase()
      label.textContent = part
      series.append(label)
    }
    for (const i of [1, 10, 20, 30, 40, 50, 60, 74, 75]) {
      const tick = document.createElement("span")
      tick.style.gridColumn = i === 75 ? "-2" : i
      tick.textContent = i === 75 ? "Final" : i
      labels.append(tick)
    }

    const cells = metrics.map(([name]) => {
      const row = table.insertRow()
      const title = document.createElement("th")
      title.scope = "row"
      title.textContent = name
      row.append(title)
      return [row.insertCell(), row.insertCell(), row.insertCell()]
    })

    let selected = 64
    function select(index) {
      const current = records[index]
      const previous = records[index - 1]
      bars[selected].tabIndex = -1
      bars[selected].setAttribute("aria-pressed", "false")
      selected = index
      bars[index].tabIndex = 0
      bars[index].setAttribute("aria-pressed", "true")
      before.textContent = previous ? "Gen. " + index : "—"
      after.textContent = index === 74 ? "Final" : "Gen. " + (index + 1)
      const key = capacity.value
      metrics.forEach(([, read, unit], i) => {
        const format = n => unit === "points" ? n.toFixed(2) + "%" : count.format(n)
        const a = previous && read(previous, previous[key])
        const b = read(current, current[key])
        cells[i][0].textContent = previous ? format(a) : "—"
        cells[i][1].textContent = format(b)
        cells[i][2].textContent = previous ? displayChange(a, b, unit) : "—"
      })
      compareExpressions(code, previous, current)
    }

    bars.forEach((bar, i) => {
      bar.onclick = () => select(i)
      bar.onkeydown = event => {
        const index = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: bars.length - 1 }[event.key]
        if (index === undefined) return
        event.preventDefault()
        if (bars[index]) {
          select(index)
          bars[index].focus()
        }
      }
    })
    // A phone can fit several generations under one fingertip.
    plot.onpointermove = event => {
      if (event.buttons !== 1) return
      const bar = document.elementFromPoint(event.clientX, event.clientY)?.closest("button")
      const index = bars.indexOf(bar)
      if (index !== -1 && index !== selected) select(index)
    }
    for (const jump of this.querySelectorAll("[data-step]")) {
      jump.onclick = () => select(Number(jump.dataset.step) - 1)
    }
    capacity.onchange = () => select(selected)
    select(selected)
    this.querySelector(".static-plot").hidden = true
    this.querySelector(".comparison").hidden = false
  }
}

customElements.define("moe-replay", PolicyReplay)
