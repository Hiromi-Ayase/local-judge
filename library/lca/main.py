import sys


def main():
    values = iter(map(int, sys.stdin.buffer.read().split()))

    n, q = next(values), next(values)
    parent = [0] + [next(values) for _ in range(n - 1)]
    size = [1] * n
    heavy = [-1] * n
    for v in range(n - 1, 0, -1):
        p = parent[v]
        size[p] += size[v]
        if heavy[p] < 0 or size[v] > size[heavy[p]]:
            heavy[p] = v
    # 最大の部分木へ続く辺をまとめる。軽い辺を上る回数は O(log N)。
    head = [0] * n
    for v in range(1, n):
        p = parent[v]
        head[v] = head[p] if heavy[p] == v else v
    answers = []
    for _ in range(q):
        u, v = next(values), next(values)
        while head[u] != head[v]:
            if head[u] < head[v]:
                u, v = v, u
            u = parent[head[u]]
        answers.append(str(min(u, v)))
    sys.stdout.write("\n".join(answers))


main()
