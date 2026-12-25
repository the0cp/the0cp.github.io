# frozen_string_literal: true

Jekyll::Hooks.register :site, :pre_render do |site|
  chapters = site.posts.docs.filter_map do |post|
    match = /\Alang-p(\d+)\z/.match(post.data["slug"])
    next unless match

    number = match[1].to_i
    post.data["cieto_chapter"] = number
    { "number" => number, "title" => post.data.fetch("title").split(": ", 2).last, "url" => post.url }
  end
  site.data["cieto_chapters"] = chapters.sort_by { |chapter| chapter["number"] }

  # Add the directory to Endpaper's layout, keeping navigation out of the feed and search index.
  layout = site.layouts.fetch("post")
  layout.content.sub!("</h1>", "</h1>{% if page.cieto_chapter %}{% include cieto-series.html %}{% endif %}")
  layout.data.fetch("tail_includes").map! { |name| name == "post-nav" ? "chapter-nav" : name }
end
