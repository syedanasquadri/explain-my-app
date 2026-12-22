# How we work

## The steps

1. **Choose one piece.** It should be something people can use, such as "email login tour", and take a few days at most.
2. **Build it on a branch**, so `main` always works.
3. **Open one pull request** when the piece is usable. GitHub runs the tests.
4. **Try the app.** The pull request lists 3 to 5 things to check by hand.
5. **Merge** when the owner says so.

## How much to check

| Change                                                                             | Before merging                                                                       |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Docs, setup and small fixes                                                        | Tests pass                                                                           |
| New tours and features                                                             | Tests pass, an AI that didn't write the code reviews it, and the owner tries the app |
| Reading people's files, hiding secrets, opening things on their computer, releases | All of the above, and the owner takes a second look                                  |

For the last row, start the pull request with **Second look needed**. Explain in plain words what could go wrong, so the owner can decide without reading every line.

## What the tests can't tell us

Tests check that the app works. They can't tell if an explanation is correct, if a beginner understands it, or if the animation looks good. That's why someone tries the app before every feature is merged.

## The first release

Early versions (0.x) go on npm so that people can try them. Version 1.0 waits until all of these are done:

- [x] The Google sign-in tour works when a real AI tool makes it
- [x] There is a tour for email and password login
- [ ] The AI picks the right tour, or says when none fits
- [ ] Three other people have tried it on their own apps, and it worked

The home screen and other topics come after the release.
