use std::io::{self, Write};

const MOD: i64 = 998244353;

struct Tree {
    sum: Vec<i64>,
    lazy: Vec<(i64, i64)>,
}
impl Tree {
    fn apply(&mut self, i: usize, length: usize, (a, b): (i64, i64)) {
        self.sum[i] = (a * self.sum[i] + b * length as i64) % MOD;
        if i < self.lazy.len() {
            let (c, d) = self.lazy[i];
            self.lazy[i] = (a * c % MOD, (a * d + b) % MOD);
        }
    }
    // 部分的に重なるときだけ、保留中の写像を子へ伝える。
    fn visit(
        &mut self,
        i: usize,
        lo: usize,
        hi: usize,
        l: usize,
        r: usize,
        update: Option<(i64, i64)>,
    ) -> i64 {
        if r <= lo || hi <= l {
            return 0;
        }
        if l <= lo && hi <= r {
            if let Some(f) = update {
                self.apply(i, hi - lo, f);
            }
            return self.sum[i];
        }
        let mid = (lo + hi) / 2;
        let f = self.lazy[i];
        if f != (1, 0) {
            self.apply(2 * i, mid - lo, f);
            self.apply(2 * i + 1, hi - mid, f);
            self.lazy[i] = (1, 0);
        }
        let left = self.visit(2 * i, lo, mid, l, r, update);
        let right = self.visit(2 * i + 1, mid, hi, l, r, update);
        self.sum[i] = (self.sum[2 * i] + self.sum[2 * i + 1]) % MOD;
        (left + right) % MOD
    }
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let n = next() as usize;
    let q = next();
    let size = n.next_power_of_two();
    let mut tree = Tree {
        sum: vec![0; 2 * size],
        lazy: vec![(1, 0); size],
    };
    for i in 0..n {
        tree.sum[size + i] = next();
    }
    for i in (1..size).rev() {
        tree.sum[i] = (tree.sum[2 * i] + tree.sum[2 * i + 1]) % MOD;
    }
    for _ in 0..q {
        let kind = next();
        let (l, r) = (next() as usize, next() as usize);
        if kind == 0 {
            tree.visit(1, 0, size, l, r, Some((next(), next())));
        } else {
            writeln!(out, "{}", tree.visit(1, 0, size, l, r, None)).unwrap();
        }
    }
}
