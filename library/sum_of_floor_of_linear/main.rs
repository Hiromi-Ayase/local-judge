use std::io::{self, Write};

fn floor_sum(mut n: i64, mut m: i64, mut a: i64, mut b: i64) -> i64 {
    let mut sum = 0;
    loop {
        sum += n * (n - 1) / 2 * (a / m) + n * (b / m);
        a %= m;
        b %= m;
        let y = a * n + b;
        if y < m {
            return sum;
        }
        n = y / m;
        b = y % m;
        std::mem::swap(&mut a, &mut m);
    }
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    for _ in 0..next() {
        writeln!(out, "{}", floor_sum(next(), next(), next(), next())).unwrap();
    }
}
