// Left position (%), size (px), fall duration (s), and starting offset (s).
const SNOWFLAKES = [
  [6, 3, 19, -12],
  [21, 2, 22, -17],
  [34, 2, 24, -5],
  [62, 3, 21, -16],
  [79, 2, 23, -4],
  [93, 2, 25, -19],
  [13, 2, 24, -8],
  [24, 3, 19, -3],
  [42, 2, 25, -14],
  [54, 2, 22, -9],
  [72, 3, 20, -12],
  [86, 2, 23, -18],
] as const;

export function ChristmasOrnaments() {
  return (
    <div className="lp-christmas" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
      <div className="lp-snow">
        {SNOWFLAKES.map(([left, size, duration, delay]) => (
          <i
            key={left}
            style={{
              left: left + "%",
              width: size,
              animationDuration: duration + "s",
              animationDelay: delay + "s",
            }}
          />
        ))}
      </div>
    </div>
  );
}
