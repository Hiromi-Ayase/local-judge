import sys


def find(parent, vertex):
    # 根へ向かいながら、親を一段飛ばして経路を短くする。
    while parent[vertex] != vertex:
        parent[vertex] = parent[parent[vertex]]
        vertex = parent[vertex]
    return vertex


def main():
    read = sys.stdin.buffer.readline
    n, q = map(int, read().split())
    parent = list(range(n))
    size = [1] * n
    answers = []
    for _ in range(q):
        kind, u, v = map(int, read().split())
        u = find(parent, u)
        v = find(parent, v)
        if kind == 0:
            if u == v:
                continue
            if size[u] < size[v]:
                u, v = v, u
            parent[v] = u  # 小さい集合を大きい集合につなぐ。
            size[u] += size[v]
        else:
            answers.append("1" if u == v else "0")
    sys.stdout.write("\n".join(answers))


if __name__ == "__main__":
    main()
