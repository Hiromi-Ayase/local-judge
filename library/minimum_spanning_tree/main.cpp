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
  int u, v, cost, id;
};

int main() {
  FAST_IO

  int n, m;
  scanf("%d%d", &n, &m);
  vector<Edge> edges(m);
  for (int i = 0; i < m; ++i) {
    auto& e = edges[i];
    scanf("%d%d%d", &e.u, &e.v, &e.cost);
    e.id = i;
  }
  sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) { return a.cost < b.cost; });

  // クラスカル法。軽い辺から、異なる連結成分を結ぶものだけを選ぶ。
  atcoder::dsu components(n);
  i64 total = 0;
  vector<int> chosen;
  for (const auto& e : edges) {
    if (components.same(e.u, e.v))
      continue;
    components.merge(e.u, e.v);
    total += e.cost;
    chosen.push_back(e.id);
  }
  printf("%lld\n", total);
  for (int id : chosen) printf("%d ", id);
  puts("");
}
