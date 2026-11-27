#include <atcoder/modint>
#include <atcoder/segtree>
#include <cstdio>

using Mint = atcoder::modint998244353;
struct Function { Mint a, b; };

// 左の区間を先に、右の区間を後に適用する。
Function compose(Function left, Function right) {
    return {right.a * left.a, right.a * left.b + right.b};
}
Function identity() { return {1, 0}; }

int main() {
    int q;
    std::scanf("%d", &q);
    atcoder::segtree<Function, compose, identity> functions(q);
    int front = 0, back = 0;
    while (q--) {
        int type;
        std::scanf("%d", &type);
        if (type == 0) {
            int a, b;
            std::scanf("%d%d", &a, &b);
            functions.set(back++, {a, b});
        } else if (type == 1) {
            ++front;
        } else {
            int x;
            std::scanf("%d", &x);
            Function f = functions.prod(front, back);
            std::printf("%d\n", (f.a * x + f.b).val());
        }
    }
}
