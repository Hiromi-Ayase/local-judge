use std::io::{self, Write};

const MOD: i64 = 998244353;
// 左の関数を先に、右の関数を後に適用する。
fn compose((a, b): (i64, i64), (c, d): (i64, i64)) -> (i64, i64) {
    (c * a % MOD, (c * b + d) % MOD)
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let mut front = Vec::new();
    let mut back = Vec::new();
    let mut suffix = (1, 0);
    for _ in 0..next() {
        match next() {
            0 => {
                let f = (next(), next());
                back.push(f);
                suffix = compose(suffix, f);
            }
            1 => {
                if front.is_empty() {
                    suffix = (1, 0);
                    let mut prefix = (1, 0);
                    while let Some(f) = back.pop() {
                        prefix = compose(f, prefix);
                        front.push(prefix);
                    }
                }
                front.pop();
            }
            _ => {
                let (a, b) = compose(front.last().copied().unwrap_or((1, 0)), suffix);
                writeln!(out, "{}", (a * next() + b) % MOD).unwrap();
            }
        }
    }
}
