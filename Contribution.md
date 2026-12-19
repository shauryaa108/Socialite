# Contributing to Socialite

Thank you for your interest in contributing to **Socialite**! Contributions of all kinds are welcome, including bug fixes, UI improvements, documentation, tests, and new features.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Ways to Contribute](#ways-to-contribute)
- [Getting Started](#getting-started)
- [Local Setup](#local-setup)
- [Branching and Commit Guidelines](#branching-and-commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Issue Reporting](#issue-reporting)
- [Security](#security)
- [License](#license)

## Code of Conduct

Please be respectful, constructive, and considerate in all issues, pull requests, and discussions. Keep feedback focused on the work and help maintain a welcoming environment for everyone.

## Ways to Contribute

You can contribute by:

- Reporting bugs with clear reproduction steps.
- Suggesting new features or improvements.
- Fixing existing issues.
- Improving frontend UI, responsiveness, and accessibility.
- Working on backend APIs and application functionality.
- Adding tests or improving existing test coverage.
- Improving documentation and setup instructions.

For larger changes, please open an issue first to discuss the proposed implementation.

## Getting Started

1. Fork the repository on GitHub:
   https://github.com/shauryaa108/Socialite

2. Clone your fork:

   ```bash
   git clone https://github.com/<your-username>/Socialite.git
   cd Socialite
   ```

3. Add the original repository as the upstream remote:

   ```bash
   git remote add upstream https://github.com/shauryaa108/Socialite.git
   ```

4. Sync your local branch with the latest changes:

   ```bash
   git checkout main
   git pull upstream main
   ```

5. Create a separate branch for your changes:

   ```bash
   git checkout -b feat/your-feature-name
   ```

## Local Setup

Socialite uses a MERN-based architecture. The frontend and backend may have separate dependency installations.

1. Navigate to the relevant project directory.
2. Install the dependencies:

   ```bash
   npm install
   ```

3. Configure the required environment variables.

   If an `.env.example` file is available, copy it to `.env` and provide your local configuration.

4. Start the development server using the scripts defined in the relevant `package.json`:

   ```bash
   npm run dev
   ```

   The available scripts may differ between the frontend and backend.

**Important:**

- Never commit `.env` files, API keys, database credentials, or authentication tokens.
- Do not commit `node_modules/` or generated build files.
- Use local development credentials and databases when testing.

## Branching and Commit Guidelines

Use short, descriptive branch names:

- `feat/<description>` — New features.
- `fix/<description>` — Bug fixes.
- `docs/<description>` — Documentation changes.
- `refactor/<description>` — Code restructuring.
- `test/<description>` — Test-related changes.

Write clear, descriptive commit messages. Conventional Commits are preferred.

Examples:

```text
feat: add comment editing functionality
fix: resolve duplicate notification count
docs: update local setup instructions
style: improve responsive feed layout
test: add post API tests
```

## Pull Request Process

Before submitting a pull request:

1. Make sure your changes are focused on a single feature or fix.
2. Test your changes locally.
3. Check that your changes do not introduce unrelated modifications.
4. Sync your branch with the latest upstream changes:

   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

5. Push your branch:

   ```bash
   git push -u origin <your-branch-name>
   ```

6. Open a pull request targeting `shauryaa108/Socialite:main`.

Include the following in your pull request:

- A clear summary of the changes.
- The reason for the change.
- Related issue references (e.g., `Closes #12`).
- Screenshots or recordings for UI changes.
- Tests performed and their results.

Please respond to review feedback and make requested changes before your PR is merged.

## Issue Reporting

When opening an issue, provide:

- A descriptive title.
- A clear explanation of the problem or proposed feature.
- Steps to reproduce the issue, where applicable.
- Expected and actual behaviour.
- Relevant screenshots, logs, or error messages.

Check existing issues before creating a new one to avoid duplicates.

## Security

Do not disclose security vulnerabilities, exposed credentials, or sensitive user information in public issues.

Contact the repository maintainer privately through GitHub if you discover a security-related problem.

## License

By contributing to Socialite, you agree that your contributions will be licensed under the repository's existing license.
