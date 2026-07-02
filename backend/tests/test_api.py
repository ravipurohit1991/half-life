"""End-to-end smoke tests for the auth + belief + review flow."""

UNIQUE = "tester@halflife.local"


def _register(client, email=UNIQUE, password="hunter2hunter2"):
    return client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password},
    )


def _auth_header(client, email=UNIQUE, password="hunter2hunter2"):
    r = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert r.status_code == 200, r.text
    token = r.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_register_and_login(client):
    r = _register(client)
    assert r.status_code == 201, r.text
    assert "access_token" in r.json()
    h = _auth_header(client)
    me = client.get("/api/v1/auth/me", headers=h)
    assert me.status_code == 200
    assert me.json()["email"] == UNIQUE


def test_belief_create_review_resolve(client):
    _register(client)
    h = _auth_header(client)

    create = client.post(
        "/api/v1/beliefs",
        headers=h,
        json={"statement": "The sky is blue.", "confidence": 0.9, "category": "world"},
    )
    assert create.status_code == 201
    bid = create.json()["id"]
    assert create.json()["review_count"] == 1

    review = client.post(
        f"/api/v1/beliefs/{bid}/reviews",
        headers=h,
        json={"confidence": 0.82, "note": "Cloudier than I thought."},
    )
    assert review.status_code == 200
    assert review.json()["confidence"] == 0.82

    resolve = client.post(
        f"/api/v1/beliefs/{bid}/resolve",
        headers=h,
        json={"outcome": True, "confidence": 0.95, "note": "Cleared up."},
    )
    assert resolve.status_code == 200
    assert resolve.json()["outcome"] is True

    # Cannot review a resolved belief.
    again = client.post(
        f"/api/v1/beliefs/{bid}/reviews",
        headers=h,
        json={"confidence": 0.5},
    )
    assert again.status_code == 409


def test_stats(client):
    _register(client)
    h = _auth_header(client)
    s = client.get("/api/v1/stats", headers=h)
    assert s.status_code == 200
    body = s.json()
    assert body["total_beliefs"] >= 0
    assert isinstance(body["calibration"], list)
    assert isinstance(body["decay"], list)


def test_unauth_blocked(client):
    assert client.get("/api/v1/beliefs").status_code == 401
