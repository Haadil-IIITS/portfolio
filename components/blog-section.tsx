'use client'

import { FileText, ArrowUpRight } from 'lucide-react'
import { ScrambleText } from '@/components/scramble-text'

const POSTS = [
  {
    id: 'POST-01',
    title: 'Understanding k-NN Imputation for Missing Data',
    excerpt: 'A deep dive into how k-Nearest Neighbors can help fill missing values in your ML pipelines.',
    date: 'Dec 2026',
    readTime: '5 min read',
    category: 'Machine Learning',
    url: '#',
  },
  {
    id: 'POST-02',
    title: 'Building Your First FastAPI Service',
    excerpt: 'Step-by-step guide to creating a production-ready REST API with FastAPI and Pydantic.',
    date: 'Nov 2026',
    readTime: '8 min read',
    category: 'Backend',
    url: '#',
  },
  {
    id: 'POST-03',
    title: 'Why I Switched From Notebooks to Pipelines',
    excerpt: 'The problems with Jupyter notebooks for production ML and how pipelines solve them.',
    date: 'Oct 2026',
    readTime: '6 min read',
    category: 'ML Ops',
    url: '#',
  },
]

export function BlogSection() {
  return (
    <section className="blog-section" id="blog">
      <div className="container">
        <header className="section-head">
          <p className="section-head__tag" data-swarm="text">
            <ScrambleText text="09 // KNOWLEDGE BASE" />
          </p>
          <h2 className="section-head__title" data-reveal data-swarm="headline">
            Latest articles
          </h2>
          <span className="section-head__rule" data-draw aria-hidden="true" data-swarm="pen" />
        </header>

        <div className="blog-grid" data-reveal-group>
          {POSTS.map((post) => (
            <article key={post.id} className="blog-card" data-swarm="surface">
              <div className="blog-card__meta" data-swarm="pop">
                <span className="blog-category">{post.category}</span>
                <span className="blog-date">{post.date}</span>
              </div>
              <h3 className="blog-title" data-swarm="text">
                <a href={post.url}>
                  {post.title}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </h3>
              <p className="blog-excerpt" data-swarm="text">{post.excerpt}</p>
              <div className="blog-footer" data-swarm="row">
                <span className="blog-read-time">
                  <FileText aria-hidden="true" />
                  {post.readTime}
                </span>
                <a href={post.url} className="blog-link">
                  Read more
                </a>
              </div>
              <span className="blog-id">{post.id}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}