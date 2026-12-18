# BIOL 2401 | Applied Question Bank

1,807 original, course-sourced practice questions for Human Anatomy & Physiology I. Created for Dr. Victor Garcia M, LSC-North Harris Faculty.

## Student access

Study and Exam Mode do not require an account or password. Each timed question has four choices, a written rationale, and a reference to the corresponding course slide. Answers shuffle per session by default. The public question bank is for practice: the original items and explanations are available to students, so do not reuse them unchanged in a high-stakes exam.

## Deploy on Netlify and enable faculty access

1. Connect this GitHub repository to Netlify. Use `node build-faculty.mjs` as the build command and `dist` as the publish directory; both are already in `netlify.toml`. Use a Git-based or CLI deployment that builds Netlify Functions, not a static-only drag-and-drop deployment.
2. In the site's **Project configuration → Environment variables**, create **`ADMIN_PASSWORD`**, mark it as containing a secret, and give it the **Functions** scope in the intended deploy context. Set the password there, never in Git, the HTML, or `netlify.toml`. This function stays locked when the variable is absent. Redeploy after adding or changing the variable.
3. Open the deploy preview. Verify Study and Exam Mode still open without signing in. Open **Exam Builder**, sign in, generate a small exam, and check both CSV downloads. Sign out after using a shared computer.

The function verifies the password, issues a two-hour HTTP-only cookie, and checks the session on the server for exam generation, item replacement, and CSV export. A direct request cannot use those features without a valid faculty session. A password change invalidates existing sessions on the new deploy. Requests are rate-limited at the protected Netlify route. No password is included in any project file.

- [Netlify environment variables for functions](https://docs.netlify.com/build/functions/environment-variables/)
- [Netlify rate limiting](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/)
- [D2L CSV import instructions](https://community.d2l.com/brightspace/kb/articles/5039-import-questions-into-the-question-library)

## Local checks

```sh
node build-faculty.mjs
node --test tests/faculty.test.mjs
```

A local open of `index.html` still runs the student modes. It cannot unlock Exam Builder without a server. Earlier standalone downloads did not have faculty access and should not be shared with students. The app's questions and original course links are unchanged.
