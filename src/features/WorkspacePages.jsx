import Icon, { BrandImage } from '../Icon'
import IconButton from '../components/IconButton'

import { documents, releaseLabel } from '../release-content.js'

export function WorkspaceFooter({ onBackup }) {
  return (
    <footer className="workspace-footer">
      <div className="footer-links">
        <a href="#overview" aria-label="Peak home" title="Peak home"><BrandImage kind="icon" size={20} /></a>
        <a href="#changelog" aria-label="Changelog" title="Changelog"><Icon name="file" size={17} /></a>
        <a href="#privacy" aria-label="Privacy" title="Privacy"><Icon name="shield" size={17} /></a>
        <a href="#terms" aria-label="Terms" title="Terms"><Icon name="book" size={17} /></a>
        <IconButton icon="download" label="Workspace backup" size={17} onClick={onBackup} />
        <a className="version" href={`#changelog-${releaseLabel}`} aria-label={`Changelog for ${releaseLabel}`}>{releaseLabel}</a>
      </div>
      <div><span>Created by Wrenier</span><Icon name="heart" size={14} /><span>© 2026. All rights reserved.</span></div>
    </footer>
  )
}

export function WorkspaceDocument({ page }) {
  const [title, content] = documents['#' + page]

  return (
    <>
      <div className="page-intro"><h1>{title}</h1></div>
      <article className="glass workspace-document" dangerouslySetInnerHTML={{ __html: content }} />
    </>
  )
}
