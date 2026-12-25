# frozen_string_literal: true

require "nokogiri"

root, baseurl = ARGV
chapters = Dir.glob("#{root}#{baseurl}/posts/lang-p*/index.html")
abort "No interpreter chapters found" if chapters.empty?

urls = (1..chapters.size).map { |number| "#{baseurl}/posts/lang-p#{number}/" }
urls.each_with_index do |url, index|
  page = Nokogiri::HTML(File.read("#{root}#{url}index.html"))
  links = page.css("main .chapter-nav ol a")
  abort "Incorrect chapter list at #{url}" unless links.map { |link| link["href"] } == urls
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

puts "Checked chapter navigation on #{urls.size} pages."
