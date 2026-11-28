use std::io::{self, Write};

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let n = next() as usize;
    let q = next();
    let mut tree = vec![i64::MAX; 2 * n];
    for v in &mut tree[n..] {
        *v = next();
    }
    for i in (1..n).rev() {
        tree[i] = tree[2 * i].min(tree[2 * i + 1]);
    }
    for _ in 0..q {
        let (mut l, mut r) = (next() as usize + n, next() as usize + n);
        let mut best = i64::MAX;
        while l < r {
            if l % 2 == 1 {
                best = best.min(tree[l]);
                l += 1;
            }
            if r % 2 == 1 {
                r -= 1;
                best = best.min(tree[r]);
            }
            l /= 2;
            r /= 2;
        }
        writeln!(out, "{best}").unwrap();
    }
}
