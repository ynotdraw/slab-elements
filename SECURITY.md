# Security policy

## Supported versions

Security fixes land in the latest minor release of the latest major version,
so upgrading within that major picks one up without breaking changes. When a
new major version comes out, the previous major gets security fixes for six
months more, as a patch to its last minor release, to give you time to
upgrade.

| Version                            | Supported                           |
| ---------------------------------- | ----------------------------------- |
| Latest minor of the latest major   | Yes                                 |
| Latest minor of the previous major | For six months after the next major |
| Older minors, and older majors     | No                                  |
| `0.x`                              | No                                  |

## Reporting a vulnerability

Report it privately through GitHub, not in a public issue, pull request, or
discussion:

1. Go to the repository's
   [Security tab](https://github.com/ynotdraw/slab-elements/security).
2. Choose **Report a vulnerability**.
3. Describe the problem, the affected version, and the steps or markup that
   reproduce it.

You'll get a reply once the report has been looked at, and an advisory is
published with the fix. Credit goes to you in the advisory unless you'd rather
it didn't.

## Verifying a release

Every release of `slab-elements` since 0.1.1 is published from GitHub Actions
with [npm provenance](https://docs.npmjs.com/generating-provenance-statements).
Each version on npm carries a signed
[SLSA v1 provenance](https://slsa.dev/spec/v1.0/provenance) attestation that
ties the tarball to the commit and the workflow run that built it, plus npm's
own publish attestation. Both are logged in Sigstore's public transparency log.

Here's how a release gets out:

- Changesets opens a Release Preview pull request. Merging it runs
  [the release workflow](.github/workflows/on-merge-branch-changeset-release-main.yml)
  on the merge commit.
- The build job has read-only permissions. The release job only publishes what
  the build made.
- The release job runs in a `release` environment that waits for me to approve
  it.
- npm [trusted publishing](https://docs.npmjs.com/trusted-publishers) swaps the
  job's OIDC token for a short-lived publish token. There's no npm token stored
  in the repository, and the package requires two-factor auth and refuses
  tokens.

To check the packages you've installed, run this in your project:

```sh
npm audit signatures
```

It verifies the registry signature of every package, and the provenance
attestation of every package that has one, `slab-elements` included. You can
also see the attestation on
[the package's npm page](https://www.npmjs.com/package/slab-elements), under
"Provenance", with a link to the exact commit and workflow run.

## Scope

This covers the `slab-elements` package. Slab is a set of headless custom
elements, so the most likely issues are in how a component handles content it's
given, such as markup or attributes that end up as script. The docs site and
the styled examples in `src/styled` aren't part of the package, but if you find
something there, report it the same way.
