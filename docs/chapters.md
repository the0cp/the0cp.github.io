# Chapter navigation

Add a `chapter` block to the YAML front matter of each post in a series.

```yaml
---
title: "Building a Register VM Interpreter - Ch. 1: Introduction and Architecture"
chapter:
  series: "Building a Register VM Interpreter"
  order: 1
  title: "Introduction and Architecture"
---
```

Use the same `series` name in every chapter. Set `order` to a unique integer
within that series. The optional `chapter.title` shortens the label in the
chapter list and navigation. It defaults to the full post title.

For example, these two posts form a new series.

```yaml
---
title: "Reading a GPU profile"
chapter:
  series: "CUDA Notes"
  order: 10
---
```

```yaml
---
title: "Finding memory bottlenecks"
chapter:
  series: "CUDA Notes"
  order: 20
---
```

Jekyll sorts the published posts by `order` and numbers them from 1.
In this example, the first post shows “Chapter 1 of 2”. Insert a post with
`order: 15` to put it between them. Filenames, dates and permalinks can stay
as they are.

Leave out `chapter` on standalone posts to keep the usual post navigation.
