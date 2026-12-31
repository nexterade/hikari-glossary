// Links to the former one-page-per-term files open the same term in the app.
const old = location.pathname.match(/^(.*\/)w\/([^/]+)\.html$/);
if (old) location.replace(old[1] + '#/w/' + old[2]);
