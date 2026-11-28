#include <bits/stdc++.h>

#include <atcoder/all>
using namespace std;
using i32 = int;
using u32 = unsigned int;
using i64 = long long;
using u64 = unsigned long long;
#define FAST_IO                \
  ios::sync_with_stdio(false); \
  cin.tie(0);
const i64 INF = 1001001001001001001;
using Modint = atcoder::static_modint<998244353>;

struct Edge {
  int to, cost;
};

int main() {
  FAST_IO

  int n, m, start, goal;
  scanf("%d%d%d%d", &n, &m, &start, &goal);
  vector<vector<Edge>> graph(n);
  for (int i = 0; i < m; ++i) {
    int from, to, cost;
    scanf("%d%d%d", &from, &to, &cost);
    graph[from].push_back({to, cost});
  }

  // 距離が最小の頂点から調べ、更新した辺の始点を記録する。
  using State = pair<i64, int>;
  priority_queue<State, vector<State>, greater<State>> queue;
  vector<i64> dist(n, numeric_limits<i64>::max());
  vector<int> parent(n, -1);
  dist[start] = 0;
  queue.push({0, start});
  while (!queue.empty()) {
    auto [d, v] = queue.top();
    queue.pop();
    if (d != dist[v])
      continue;
    if (v == goal)
      break;
    for (auto [to, cost] : graph[v]) {
      if (d + cost < dist[to]) {
        dist[to] = d + cost;
        parent[to] = v;
        queue.push({dist[to], to});
      }
    }
  }
  if (parent[goal] == -1) {
    puts("-1");
    return 0;
  }
  vector<int> path;
  for (int v = goal; v != start; v = parent[v]) path.push_back(v);
  reverse(path.begin(), path.end());
  printf("%lld %zu\n", dist[goal], path.size());
  for (int v : path) printf("%d %d\n", parent[v], v);
}
