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

struct Function {
  Modint a, b;
};

// 左の区間を先に、右の区間を後に適用する。
Function compose(Function left, Function right) {
  return {right.a * left.a, right.a * left.b + right.b};
}
Function identity() { return {1, 0}; }

int main() {
  FAST_IO

  int q;
  scanf("%d", &q);
  atcoder::segtree<Function, compose, identity> functions(q);
  int front = 0, back = 0;
  while (q--) {
    int type;
    scanf("%d", &type);
    if (type == 0) {
      int a, b;
      scanf("%d%d", &a, &b);
      functions.set(back++, {a, b});
    } else if (type == 1) {
      ++front;
    } else {
      int x;
      scanf("%d", &x);
      Function f = functions.prod(front, back);
      printf("%d\n", (f.a * x + f.b).val());
    }
  }
}
