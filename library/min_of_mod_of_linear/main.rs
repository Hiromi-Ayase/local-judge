use std::io::{self, Write};

fn minimum(mut n: i64, mut m: i64, mut a: i64, mut b: i64) -> i64 {
    let mut best = b;
    while a != 0 {
        if 2 * a > m {
            b = (b + a * (n - 1)) % m;
            a = m - a;
        }
        best = best.min(b);
        let wraps = (a * (n - 1) + b) / m;
        if wraps == 0 {
            break;
        }
        // 各周回の最初の余りだけを残すと、法は m から a に縮む。
        (n, m, a, b) = (wraps, a, (-m).rem_euclid(a), (b - m).rem_euclid(a));
        best = best.min(b);
    }
    best
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    for _ in 0..next() {
        writeln!(out, "{}", minimum(next(), next(), next(), next())).unwrap();
    }
}
