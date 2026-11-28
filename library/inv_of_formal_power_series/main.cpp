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

using Polynomial = vector<Modint>;

Polynomial inverse(const Polynomial& f) {
  int n = f.size();
  Polynomial g = {f[0].inv()};
  while (int(g.size()) < n) {
    int m = min(n, 2 * int(g.size()));
    Polynomial prefix(f.begin(), f.begin() + m);
    // f*g = 1 + e なら、f*g*(2-f*g) = 1 - e^2。正しい項数が倍になる。
    Polynomial correction = atcoder::convolution(prefix, g);
    correction.resize(m);
    for (Modint& term : correction) term = -term;
    correction[0] += 2;
    g = atcoder::convolution(g, correction);
    g.resize(m);
  }
  return g;
}

int main() {
  FAST_IO

  int n;
  scanf("%d", &n);
  Polynomial f(n);
  for (auto& term : f) {
    int a;
    scanf("%d", &a);
    term = a;
  }
  auto g = inverse(f);
  for (int i = 0; i < n; ++i) printf("%d%c", g[i].val(), i + 1 == n ? '\n' : ' ');
}
