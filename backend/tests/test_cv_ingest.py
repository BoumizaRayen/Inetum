from backend.services.cv_ingest import parse_cv_to_profile


def test_parse_cv_to_profile_minimal():
    raw = """
    Mohamed Test
    Data Engineer
    Email: mohamed@example.com
    Experience: 6 years
    Skills: Python, SQL, AWS, Airflow
    """
    profile = parse_cv_to_profile("mohamed_cv.docx", raw)
    assert profile["full_name"]
    assert profile["years_experience"] >= 1
    assert isinstance(profile["skills"], list)
    assert profile["contact"]["email"] == "mohamed@example.com"

