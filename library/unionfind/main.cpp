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
  cin >> n >> q;
  atcoder::dsu groups(n);  // 最初は各頂点が別々の集合に属する。
  for (int i = 0; i < q; ++i) {
    int type, u, v;
    cin >> type >> u >> v;
    if (type == 0) {
      groups.merge(u, v);
    } else {
      cout << groups.same(u, v) << '\n';
    }
  }
}
