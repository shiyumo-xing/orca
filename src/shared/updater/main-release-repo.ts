/**
 * GitHub repository that publishes this build's releases.
 *
 * Fork builds must update from the fork: pointing the updater at upstream would
 * replace the custom package with the official one.
 */
export const MAIN_RELEASE_REPO = 'shiyumo-xing/orca'

const MAIN_RELEASE_REPO_URL = `https://github.com/${MAIN_RELEASE_REPO}`

/** Generic provider feed for the latest stable release. */
export const MAIN_RELEASE_LATEST_DOWNLOAD_URL = `${MAIN_RELEASE_REPO_URL}/releases/latest/download`

/** Release page redirect used to resolve the latest stable tag. */
export const MAIN_RELEASE_LATEST_URL = `${MAIN_RELEASE_REPO_URL}/releases/latest`

/** Base URL for a tagged release's assets and update manifests. */
export const MAIN_RELEASE_DOWNLOAD_BASE_URL = `${MAIN_RELEASE_REPO_URL}/releases/download`

/** Atom feed covering every published release tag. */
export const MAIN_RELEASE_ATOM_FEED_URL = `${MAIN_RELEASE_REPO_URL}/releases.atom`

/** Human-facing releases page. */
export const MAIN_RELEASE_PAGE_URL = `${MAIN_RELEASE_REPO_URL}/releases`

/** GitHub REST API base for the release repository. */
export const MAIN_RELEASE_REPO_API_URL = `https://api.github.com/repos/${MAIN_RELEASE_REPO}`

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Matches `href="https://github.com/<repo>/releases/tag/<tag>"` in the Atom feed. */
export const MAIN_RELEASE_TAG_HREF_RE = new RegExp(
  `href="https://github\\.com/${escapeRegExp(MAIN_RELEASE_REPO)}/releases/tag/([^"]+)"`
)

/** Matches the `/releases/latest` redirect path `/<repo>/releases/tag/<tag>`. */
export const MAIN_RELEASE_TAG_PATH_RE = new RegExp(
  `^/${escapeRegExp(MAIN_RELEASE_REPO)}/releases/tag/([^/]+)$`
)
