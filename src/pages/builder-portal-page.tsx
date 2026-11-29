import { Link } from 'react-router-dom'
import { KpiStrip } from '../components/portal/kpi-strip'
import { PipelineStatus } from '../components/portal/pipeline-status'
import { ProjectCard } from '../components/portal/project-card'
import { UploadDropzone } from '../components/portal/upload-dropzone'
import { DEMO_SLUG } from '../data/demo-residence'
import { usePortalStore } from '../store/portal-store'

export function BuilderPortalPage() {
  const projects = usePortalStore((state) => state.projects)
  const jobStage = usePortalStore((state) => state.jobStage)
  const jobLabel = usePortalStore((state) => state.jobLabel)
  const runDemoPipeline = usePortalStore((state) => state.runDemoPipeline)

  const pipelineBusy = jobStage !== null && jobStage !== 'READY'
  const liveUnits = projects.reduce((total, project) => total + project.unitCount, 0)
  const published = projects.filter((project) => project.lifecycle === 'PUBLISHED').length

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-32 sm:px-8">
      <header className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="rise">
          <p className="eyebrow">Atelier Portal</p>
          <h1 className="mt-4 font-display text-5xl font-light leading-[1.02] tracking-tight sm:text-7xl">
            Draw once.
            <br />
            <em className="font-light italic text-brass">Walk</em> every residence.
          </h1>
        </div>
        <p className="rise max-w-md text-lg leading-relaxed text-stone" style={{ '--i': 2 } as React.CSSProperties}>
          Upload architectural drawings and receive a light-baked, walkable showcase, curated by your studio and
          approved by you before a single buyer sees it.
        </p>
      </header>

      <section className="mt-14">
        <KpiStrip
          items={[
            { label: 'Active Towers', value: String(projects.length), note: 'Across all developments' },
            { label: 'Avg. Light-Bake', value: '42 min', note: 'Cycles, per tower' },
            { label: 'Live Synced Units', value: String(liveUnits), note: 'Inventory in sync' },
            { label: 'Published Showcases', value: String(published), note: 'Open to buyers' },
          ]}
        />
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="rise" style={{ '--i': 3 } as React.CSSProperties}>
          <UploadDropzone
            disabled={pipelineBusy}
            onSubmit={runDemoPipeline}
            onLoadDemo={() => runDemoPipeline('Aurelia Residences — demo residence')}
          />
        </div>
        <div className="glass rise rounded-3xl p-6 sm:p-8" style={{ '--i': 4 } as React.CSSProperties}>
          <p className="eyebrow">Studio pipeline</p>
          <h2 className="mt-2 font-display text-3xl font-light">{jobLabel ?? 'Awaiting a drawing'}</h2>
          <div className="mt-8">
            <PipelineStatus stage={jobStage} />
          </div>
          {jobStage === 'READY' && (
            <Link
              to={`/staging/${DEMO_SLUG}`}
              className="mt-8 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-brass"
            >
              Open in HITL Staging →
            </Link>
          )}
        </div>
      </section>

      <section className="mt-16">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-4xl font-light">Developments</h2>
          <p className="eyebrow">{projects.length} projects</p>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, index) => (
            <ProjectCard key={project.slug} project={project} index={index} />
          ))}
        </div>
      </section>
    </div>
  )
}
