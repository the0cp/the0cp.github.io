# frozen_string_literal: true

require "nokogiri"

root, baseurl = ARGV
series = {}
pages = []

Dir.glob("#{root}#{baseurl}/**/*.html").each do |path|
  html = File.read(path)
  next unless html.include?('class="chapter-nav"')

  page = Nokogiri::HTML(html)
  url = path.delete_prefix(root).delete_suffix("index.html")
  nav = page.at_css("main .chapter-nav")
  abort "Missing chapter list at #{url}" unless nav

  name = nav["aria-label"]
  urls = nav.css("ol a").map { |link| link["href"] }
  series[name] ||= urls
  abort "Inconsistent chapter list at #{url}" unless series[name] == urls
  index = urls.index(url)
  abort "Missing chapter at #{url}" unless index
  pages << url

  current = page.css('main .chapter-nav a[aria-current="page"]')
  abort "Incorrect current chapter at #{url}" unless current.map { |link| link["href"] } == [url]

  progress = page.at_css("main .chapter-nav progress")
  unless progress && progress["value"].to_i == index + 1 && progress["max"].to_i == urls.size
    abort "Incorrect progress at #{url}"
  end

  neighbors = [urls.take(index).last, urls[index + 1]].compact
  %w[main #tail-wrapper].each do |region|
    targets = page.css("#{region} .chapter-nav > a").map { |link| link["href"] }
    abort "Incorrect chapter navigation in #{region} at #{url}" unless targets == neighbors
  end
end

abort "Missing chapter navigation" if pages.empty?
abort "Missing or duplicated chapters" unless series.values.flatten.sort == pages.sort

puts "Checked chapter navigation on #{pages.size} pages in #{series.size} series."
