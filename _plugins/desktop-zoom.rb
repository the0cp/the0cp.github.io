# frozen_string_literal: true

module ChirpyDesktopZoom
  FACTOR = 1.25
  DESKTOP = "(pointer: fine)"
  OTHER_POINTERS = "(not #{DESKTOP})"
  WIDTH = /\((min-width|max-width):\s*(\d+(?:\.\d+)?)px\)/

  def self.apply(css)
    # CSS zoom scales lengths but leaves viewport media queries in CSS pixels.
    # Evaluate width rules against the scaled layout on mouse/trackpad devices.
    css.gsub(/@media\s*([^{}]+)\{/) do
      queries = Regexp.last_match(1).split(",").flat_map do |entry|
        query = entry.strip
        next query unless query.match?(WIDTH)

        scaled = query.gsub(WIDTH) do
          feature, width = Regexp.last_match.captures
          pixels = (width.to_f * FACTOR).round(4).to_s.delete_suffix(".0")
          "(#{feature}: #{pixels}px)"
        end

        ["#{query} and #{OTHER_POINTERS}", "#{scaled} and #{DESKTOP}"]
      end

      "@media #{queries.join(', ')}{"
    end + <<~CSS

      @media #{DESKTOP} {
        :root {
          zoom: #{FACTOR};
          --chirpy-layout-width: calc(100vw / #{FACTOR});
          --chirpy-layout-height: calc(100vh / #{FACTOR});
        }
      }
    CSS
  end
end

Jekyll::Hooks.register :pages, :post_render do |page|
  next unless page.path.tr("\\", "/") == "assets/css/#{page.site.config.fetch('theme')}.scss"

  page.output = ChirpyDesktopZoom.apply(page.output)
end
