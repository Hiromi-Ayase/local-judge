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
  Modint total = 1;  // 空列を含む部分列の種類数
  unordered_map<int, Modint> ending;
  for (int i = 0; i < n; ++i) {
    int x;
    scanf("%d", &x);
    // どの部分列にも x を付けられる。以前から x で終わるものは重複する。
    Modint before = total;
    total += before - ending[x];
    ending[x] = before;
  }
  printf("%d\n", (total - 1).val());
}
