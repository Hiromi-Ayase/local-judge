#include <algorithm>
#include <cstdio>
#include <functional>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

struct Edge { int to, cost; };

int main() {
    int n, m, start, goal;
    std::scanf("%d%d%d%d", &n, &m, &start, &goal);
    std::vector<std::vector<Edge>> graph(n);
    for (int i = 0; i < m; ++i) {
        int from, to, cost;
        std::scanf("%d%d%d", &from, &to, &cost);
        graph[from].push_back({to, cost});
    }

    // 距離が最小の頂点から調べ、更新した辺の始点を記録する。
    using State = std::pair<long long, int>;
    std::priority_queue<State, std::vector<State>, std::greater<State>> queue;
    std::vector<long long> dist(n, std::numeric_limits<long long>::max());
    std::vector<int> parent(n, -1);
    dist[start] = 0;
    queue.push({0, start});
    while (!queue.empty()) {
        auto [d, v] = queue.top();
        queue.pop();
        if (d != dist[v]) continue;
        if (v == goal) break;
        for (auto [to, cost] : graph[v]) {
            if (d + cost < dist[to]) {
                dist[to] = d + cost;
                parent[to] = v;
                queue.push({dist[to], to});
            }
        }
    }
    if (parent[goal] == -1) {
        std::puts("-1");
        return 0;
    }
    std::vector<int> path;
    for (int v = goal; v != start; v = parent[v]) path.push_back(v);
    std::reverse(path.begin(), path.end());
    std::printf("%lld %zu\n", dist[goal], path.size());
    for (int v : path) std::printf("%d %d\n", parent[v], v);
}
