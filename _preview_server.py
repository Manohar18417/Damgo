#!/usr/bin/env python3
"""Local preview server that mimics Vite: serve from public/ for static assets,
fall back to repo root for html/js/css. This makes /damgo-mark.svg, /images/*.jpg
resolve the same way they do on the built Netlify site."""
import http.server, socketserver, os, urllib.parse, posixpath

ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(ROOT, 'public')

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def translate_path(self, path):
        # Normalise
        path = urllib.parse.urlparse(path).path
        path = urllib.parse.unquote(path)
        # Candidate 1: public/<path> (like Vite copy of public/)
        rel = path.lstrip('/')
        if rel:
            pub_candidate = os.path.join(PUBLIC, *rel.split('/'))
            if os.path.isfile(pub_candidate):
                return pub_candidate
        # Candidate 2: repo root
        return super().translate_path(path)

    def log_message(self, *a):
        pass

if __name__ == '__main__':
    os.chdir(ROOT)
    with socketserver.TCPServer(('127.0.0.1', 4174), Handler) as httpd:
        print('preview on http://127.0.0.1:4174')
        httpd.serve_forever()
