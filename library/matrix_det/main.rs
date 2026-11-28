use std::io;

const MOD: i64 = 998244353;
fn power(mut x: i64, mut e: i64) -> i64 {
    let mut y = 1;
    while e > 0 {
        if e & 1 == 1 {
            y = y * x % MOD;
        }
        x = x * x % MOD;
        e /= 2;
    }
    y
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let n = next() as usize;
    let mut rows: Vec<Vec<i64>> = (0..n).map(|_| (0..n).map(|_| next()).collect()).collect();
    let mut det = 1;
    for j in 0..n {
        let Some(p) = (j..n).find(|&r| rows[r][j] != 0) else {
            println!("0");
            return;
        };
        if p != j {
            rows.swap(p, j);
            det = MOD - det;
        }
        let pivot = rows[j].clone();
        det = det * pivot[j] % MOD;
        let inv = power(pivot[j], MOD - 2);
        for row in &mut rows[j + 1..] {
            let factor = (MOD - row[j]) * inv % MOD;
            for k in j + 1..n {
                row[k] = (row[k] + factor * pivot[k]) % MOD;
            }
        }
    }
    println!("{det}");
}
