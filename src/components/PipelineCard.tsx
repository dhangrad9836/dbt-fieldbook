import { Boxes, CircleCheck, Database, History, Layers, RefreshCw, ShieldCheck } from 'lucide-react';

export function PipelineCard() {
  return (
    <div className="pipeline-card" aria-label="Example dbt pipeline from raw inputs to production marts">
      <div className="pipeline-glow" aria-hidden="true" />
      <div className="pipeline-head">
        <div>
          <p className="pipeline-kicker">Project 02 · The Auditor</p>
          <h2>One pipeline, every dbt idea</h2>
        </div>
        <span className="pipeline-live">
          <span className="pipeline-pulse" />
          in prod
        </span>
      </div>

      <div className="pipeline-flow">
        <div className="pipeline-row pipeline-sources">
          <div className="pipeline-node node-source">
            <Database size={14} />
            <span>raw.job_postings</span>
          </div>
          <div className="pipeline-node node-source">
            <Database size={14} />
            <span>raw.job_skills</span>
          </div>
        </div>

        <div className="pipeline-line" aria-hidden="true">
          <span />
        </div>

        <div className="pipeline-node node-staging">
          <Layers size={15} />
          <span>stg_postings</span>
          <em>staging</em>
        </div>

        <div className="pipeline-line" aria-hidden="true">
          <span />
        </div>

        <div className="pipeline-node node-marts">
          <Boxes size={15} />
          <span>fct_postings · dim_jobs · bridge_job_skills</span>
          <em>marts</em>
        </div>

        <div className="pipeline-line pipeline-line-split" aria-hidden="true">
          <span />
          <span />
        </div>

        <div className="pipeline-row pipeline-outputs">
          <div className="pipeline-node node-output">
            <ShieldCheck size={14} />
            <span>tests</span>
          </div>
          <div className="pipeline-node node-output">
            <RefreshCw size={14} />
            <span>incremental</span>
          </div>
          <div className="pipeline-node node-output">
            <History size={14} />
            <span>snapshots</span>
          </div>
        </div>
      </div>

      <div className="pipeline-foot">
        <code>dbt build --target prod</code>
        <span className="pipeline-status">
          <CircleCheck size={14} />
          All checks passed
        </span>
      </div>
    </div>
  );
}
