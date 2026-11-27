#include <atcoder/dsu>
#include <algorithm>
#include <cstdio>
#include <vector>

struct Edge { int u, v, cost, id; };

int main() {
    int n, m;
    std::scanf("%d%d", &n, &m);
    std::vector<Edge> edges(m);
    for (int i = 0; i < m; ++i) {
        auto& e = edges[i];
        std::scanf("%d%d%d", &e.u, &e.v, &e.cost);
        e.id = i;
    }
    std::sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) {
        return a.cost < b.cost;
    });

    // クラスカル法。軽い辺から、異なる連結成分を結ぶものだけを選ぶ。
    atcoder::dsu components(n);
    long long total = 0;
    std::vector<int> chosen;
    for (const auto& e : edges) {
        if (components.same(e.u, e.v)) continue;
        components.merge(e.u, e.v);
        total += e.cost;
        chosen.push_back(e.id);
    }
    std::printf("%lld\n", total);
    for (int id : chosen) std::printf("%d ", id);
    std::puts("");
}
