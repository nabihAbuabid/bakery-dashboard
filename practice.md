# Working practices

Rules for anyone (person or AI assistant) working in this repository.

## 1. Commit and push every approved feature

- As soon as a feature or change is approved, commit it and push it to the
  remote. Don't leave approved work only on a local machine.
- One feature per commit, with a message that says what changed and why.
- Push to a feature branch and open a pull request into `main`.
- Spec updates (`spec.md`) are merged into `main` without waiting for a
  further go-ahead.

## 2. Keep the README up to date

- The repository has a `README.md` that describes the dashboard and lists
  its features.
- Every time a feature is added, changed or removed, update the README's
  description and feature list in the same commit.
- The README must always match what `spec.md` and the app actually do.
