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

using Matrix = vector<vector<Modint>>;

Matrix multiply(const Matrix& a, const Matrix& b) {
  int n = a.size();
  Matrix c(n, vector<Modint>(n));
  for (int i = 0; i < n; ++i)
    for (int k = 0; k < n; ++k) {
      Modint factor = a[i][k];
      if (factor == 0)
        continue;
      for (int j = 0; j < n; ++j) c[i][j] += factor * b[k][j];
    }
  return c;
}

int main() {
  FAST_IO

  int n;
  i64 exponent;
  cin >> n >> exponent;
  Matrix a(n, vector<Modint>(n)), answer(n, vector<Modint>(n));
  for (int i = 0; i < n; ++i) {
    answer[i][i] = 1;
    for (auto& entry : a[i]) {
      int x;
      cin >> x;
      entry = x;
    }
  }
  // 下位ビットから調べ、指数に含まれる 2 のべきだけを掛ける。
  while (exponent > 0) {
    if (exponent & 1)
      answer = multiply(answer, a);
    exponent >>= 1;
    if (exponent)
      a = multiply(a, a);
  }
  for (const auto& row : answer) {
    for (Modint x : row) cout << x.val() << ' ';
    cout << '\n';
  }
}
