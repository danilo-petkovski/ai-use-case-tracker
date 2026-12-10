export const GITHUB_REPO_URL = 'https://github.com/danilo-petkovski/ai-use-case-tracker'

export function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white py-4 text-center text-sm text-gray-500">
      AI Use-Case Tracker ·{' '}
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
      >
        Source code on GitHub
      </a>
    </footer>
  )
}
