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

int main() {
  FAST_IO

  int n, q;
  scanf("%d%d", &n, &q);
  int levels = 1;
  while ((1 << levels) < n) ++levels;
  // up[k][v] は v の 2^k 個上の祖先。根の親は根とする。
  vector<vector<int>> up(levels, vector<int>(n));
  vector<int> depth(n);
  for (int v = 1; v < n; ++v) {
    scanf("%d", &up[0][v]);
    depth[v] = depth[up[0][v]] + 1;
  }
  for (int k = 1; k < levels; ++k) {
    for (int v = 0; v < n; ++v) up[k][v] = up[k - 1][up[k - 1][v]];
  }
  while (q--) {
    int u, v;
    scanf("%d%d", &u, &v);
    if (depth[u] < depth[v])
      swap(u, v);
    int difference = depth[u] - depth[v];
    for (int k = 0; k < levels; ++k) {
      if ((difference >> k) & 1)
        u = up[k][u];
    }
    if (u != v) {
      // 祖先が異なる間だけ二頂点を上げると、LCA の直下で止まる。
      for (int k = levels - 1; k >= 0; --k) {
        if (up[k][u] != up[k][v]) {
          u = up[k][u];
          v = up[k][v];
        }
      }
      u = up[0][u];
    }
    printf("%d\n", u);
  }
}
