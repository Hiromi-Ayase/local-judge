use std::io::{self, Write};

const MOD: i64 = 998244353;
type Matrix = Vec<Vec<i64>>;
fn multiply(a: &Matrix, b: &Matrix) -> Matrix {
    let n = a.len();
    let mut c = vec![vec![0; n]; n];
    for (i, row) in a.iter().enumerate() {
        for (k, &x) in row.iter().enumerate() {
            if x == 0 {
                continue;
            }
            for (v, &y) in c[i].iter_mut().zip(&b[k]) {
                *v = (*v + x * y) % MOD;
            }
        }
    }
    c
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let n = next() as usize;
    let mut k = next();
    let mut a: Matrix = (0..n).map(|_| (0..n).map(|_| next()).collect()).collect();
    let mut answer = vec![vec![0; n]; n];
    for (i, row) in answer.iter_mut().enumerate() {
        row[i] = 1;
    }
    while k > 0 {
        if k & 1 == 1 {
            answer = multiply(&answer, &a);
        }
        k /= 2;
        if k > 0 {
            a = multiply(&a, &a);
        }
    }
    for row in answer {
        for x in row {
            write!(out, "{x} ").unwrap();
        }
        writeln!(out).unwrap();
    }
}
