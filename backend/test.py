import urllib.request, urllib.error
try:
    req = urllib.request.Request('http://localhost:8001/api/tender/analyze', data=b'{"text": "python sql"}', headers={'Content-Type': 'application/json'}, method='POST')
    res = urllib.request.urlopen(req)
    print("SUCCESS")
    print(res.read().decode())
except urllib.error.HTTPError as e:
    print("HTTP ERROR:", e.code)
    print(e.read().decode())
