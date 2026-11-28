import sys


def main():
    # 接尾辞オートマトンの各状態は、連続した長さの部分文字列を表す。
    edges = [{}]
    link = [-1]
    length = [0]
    last = 0
    for c in sys.stdin.buffer.readline().strip():
        cur = len(edges)
        edges.append({})
        length.append(length[last] + 1)
        link.append(0)
        p = last
        while p >= 0 and c not in edges[p]:
            edges[p][c] = cur
            p = link[p]
        if p >= 0:
            q = edges[p][c]
            if length[p] + 1 == length[q]:
                link[cur] = q
            else:
                clone = len(edges)
                edges.append(edges[q].copy())
                length.append(length[p] + 1)
                link.append(link[q])
                link[cur] = link[q] = clone
                while p >= 0 and edges[p].get(c) == q:
                    edges[p][c] = clone
                    p = link[p]
        last = cur
    print(sum(length[v] - length[link[v]] for v in range(1, len(edges))))


main()
