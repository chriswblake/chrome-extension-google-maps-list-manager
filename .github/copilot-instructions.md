
# Planning

- The README and `/docs` area are the design, architecture, requirements specification. They come before the code, not as a result. If user facing features are modified, it must be updated first, and approved by the user before implementation.

A typical workflow is like this:
1. User proposes new features or a change.
2. Agent reviews proposal and determines if it is minor or major.
  - If minor, direct changes are made.
  - If major, the necessary documentation / README is updated first.
  - Technical details and any detailed implementation information go in the .temp folder, not in the documentation.
3. Agent confirms documentation is correct.
4. Implementation of the change is carried out based on the approved documentation.


# Implementation

- 1 branch per feature from the readme. Check off items in the readme as you go, committing only that line and related code.
- Use conventional commits.
- Use non-fast-forward merges.
- Only commit changes related to the feature being implemented.
- If foundational/infractructure changes are needed, do those on a separate branch before the feature branch.
- Use design and styling that matches existing google maps UI.

# Review

- When finished, use a subagent with ponytail to ensure the implementation is easy to maintain and prefers simplicity over complexity.
- When finished, use a subagent to verify the implementation works according to the documentation.
- When finished, use a subagent with no usage experience or prior knowledge to try the new feature. The agent should provide UX feedback and suggestions to make it easier to use.

<!-- - Use Playwright to actually test the implemented feature. -->