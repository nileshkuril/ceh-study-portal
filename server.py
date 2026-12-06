import http.server
import socket
import os
import sys

PORT = 4001
BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        # Enable CORS and disable cache during active study development
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def guess_type(self, path):
        mime_type = super().guess_type(path)
        if path.endswith(".json"):
            return "application/json"
        if path.endswith(".js"):
            return "application/javascript"
        if path.endswith(".html"):
            return "text/html; charset=utf-8"
        return mime_type

    def log_message(self, format, *args):
        # Suppress routine log spam, keep output clean
        pass

class DualStackThreadingServer(http.server.ThreadingHTTPServer):
    address_family = socket.AF_INET6
    daemon_threads = True

    def server_bind(self):
        # Allow dual-stack (IPv4 and IPv6 on port 4001 simultaneously)
        try:
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        except Exception:
            pass
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        super().server_bind()

def run():
    try:
        # Bind to dual-stack wildcard '::'
        server = DualStackThreadingServer(("::", PORT), CustomHandler)
    except Exception as e:
        # Fallback to standard IPv4 if IPv6 dual-stack fails
        print(f"Fallback to IPv4 due to: {e}")
        DualStackThreadingServer.address_family = socket.AF_INET
        server = DualStackThreadingServer(("0.0.0.0", PORT), CustomHandler)

    print(f"==================================================")
    print(f"  CEH Study Portal Server is LIVE!")
    print(f"  URLs:")
    print(f"    -> http://localhost:{PORT}")
    print(f"    -> http://127.0.0.1:{PORT}")
    print(f"  Serving: {BASE_DIR}")
    print(f"==================================================")
    sys.stdout.flush()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")

if __name__ == "__main__":
    run()
