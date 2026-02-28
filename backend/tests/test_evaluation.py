from backend.services.evaluation import mrr_at_k, ndcg_at_k


def test_mrr_at_k():
    assert mrr_at_k([0, 0, 1, 0], k=10) == 1 / 3
    assert mrr_at_k([0, 0, 0], k=10) == 0.0


def test_ndcg_at_k_range():
    score = ndcg_at_k([1, 0, 1, 0], k=10)
    assert 0.0 <= score <= 1.0

