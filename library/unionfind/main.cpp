#include <atcoder/dsu>
#include <iostream>

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    int n, q;
    std::cin >> n >> q;
    atcoder::dsu groups(n);  // 最初は各頂点が別々の集合に属する。
    for (int i = 0; i < q; ++i) {
        int type, u, v;
        std::cin >> type >> u >> v;
        if (type == 0) {
            groups.merge(u, v);
        } else {
            std::cout << groups.same(u, v) << '\n';
        }
    }
}
