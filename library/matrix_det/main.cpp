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

  int n;
  scanf("%d", &n);
  vector<vector<Modint>> a(n, vector<Modint>(n));
  for (auto& row : a)
    for (auto& entry : row) {
      int x;
      scanf("%d", &x);
      entry = x;
    }
  Modint det = 1;
  for (int j = 0; j < n; ++j) {
    int pivot = j;
    while (pivot < n && a[pivot][j] == 0) ++pivot;
    if (pivot == n) {
      puts("0");
      return 0;
    }
    if (pivot != j) {
      swap(a[pivot], a[j]);
      det = -det;
    }
    // 他の行の定数倍を引いても行列式は変わらない。最後に対角成分の積が残る。
    det *= a[j][j];
    Modint inverse = a[j][j].inv();
    for (int i = j + 1; i < n; ++i) {
      Modint ratio = a[i][j] * inverse;
      for (int k = j + 1; k < n; ++k) a[i][k] -= ratio * a[j][k];
    }
  }
  printf("%d\n", det.val());
}
