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

int size_of(u64 s) { return __builtin_popcountll(s); }

int main() {
  FAST_IO

  int n, m;
  cin >> n >> m;
  vector<u64> neighbors(n);
  for (int e = 0; e < m; ++e) {
    int u, v;
    cin >> u >> v;
    neighbors[u] |= 1ULL << v;
    neighbors[v] |= 1ULL << u;
  }

  // 左半分の各部分集合 s に対し、その中で最大の独立集合を覚える。
  int middle = n / 2;
  int left_count = 1 << middle;
  vector<int> best(left_count);
  for (int s = 1; s < left_count; ++s) {
    int v = __builtin_ctz(s), bit = 1 << v, rest = s ^ bit;
    int skip = best[rest];
    int take = bit | best[rest & ~neighbors[v]];
    best[s] = size_of(take) > size_of(skip) ? take : skip;
  }

  // 右側では独立集合だけを列挙し、左側でまだ選べる頂点と組み合わせる。
  u64 answer = 0;
  auto search = [&](auto&& self, int v, u64 chosen, u64 allowed) -> void {
    if (v == n) {
      u64 candidate = chosen | best[allowed & (left_count - 1)];
      if (size_of(candidate) > size_of(answer))
        answer = candidate;
      return;
    }
    self(self, v + 1, chosen, allowed);
    if (allowed & (1ULL << v))
      self(self, v + 1, chosen | (1ULL << v), allowed & ~neighbors[v]);
  };
  search(search, middle, 0, (1ULL << n) - 1);
  cout << size_of(answer) << '\n';
  for (int v = 0; v < n; ++v)
    if (answer & (1ULL << v))
      cout << v << ' ';
  cout << '\n';
}
