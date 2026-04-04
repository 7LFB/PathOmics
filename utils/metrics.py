"""Evaluation metric utilities."""


def accuracy(correct: int, total: int) -> float:
    return float(correct) / float(total) if total else 0.0
