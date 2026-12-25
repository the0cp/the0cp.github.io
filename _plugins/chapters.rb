# frozen_string_literal: true

Jekyll::Hooks.register :site, :pre_render do |site|
  series = Hash.new { |groups, name| groups[name] = {} }
  site.posts.docs.each do |post|
    chapter = post.data["chapter"]
    next if chapter.nil?

    unless chapter.is_a?(Hash) && chapter["series"].is_a?(String) && !chapter["series"].strip.empty? &&
           chapter["order"].is_a?(Integer)
      raise Jekyll::Errors::FatalException, "#{post.relative_path}: chapter needs a series name and an integer order"
    end
    if chapter.key?("title") && !(chapter["title"].is_a?(String) && !chapter["title"].strip.empty?)
      raise Jekyll::Errors::FatalException, "#{post.relative_path}: chapter.title must be a non-empty string"
    end

    group = series[chapter["series"]]
    order = chapter["order"]
    if group.key?(order)
      raise Jekyll::Errors::FatalException,
            "#{post.relative_path}: chapter.order #{order} already used by #{group[order].relative_path}"
    end
    group[order] = post
  end

  series.each_value do |group|
    posts = group.sort.map(&:last)
    links = posts.map do |post|
      { "title" => post.data["chapter"].fetch("title", post.data["title"]), "url" => post.url }
    end

    # The order is a sort key. Progress and neighbors use the published chapters' positions.
    posts.each_with_index do |post, index|
      post.data["chapter_nav"] = {
        "chapters" => links,
        "position" => index + 1,
        "previous" => index.positive? ? links[index - 1] : nil,
        "next" => links[index + 1]
      }
    end
  end

  # Add the directory to Endpaper's layout, keeping navigation out of the feed and search index.
  layout = site.layouts.fetch("post")
  layout.content.sub!("</h1>", "</h1>{% if page.chapter_nav %}{% include chapter-list.html %}{% endif %}")
  layout.data.fetch("tail_includes").map! { |name| name == "post-nav" ? "chapter-nav" : name }
end
