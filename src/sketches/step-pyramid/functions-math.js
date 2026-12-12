

export function arrAvg (arr) {
	return arr.reduce((a,b) => a + b, 0) / arr.length
}

export function mapRange (value, a, b, c, d) {
    // first map value from (a..b) to (0..1)
    value = (value - a) / (b - a);
    // then map it from (0..1) to (c..d) and return it
    return c + value * (d - c);
}

export function constrainRange (value, low, high) {
	if (value<=low){
		value = low
	} else if (value>=high){
		value = high
	}
    return value;
}

function getLogFrequencyBins(freqMin, freqMax, numBins, logBase) {
	let bins = [];
	let minLog = log(freqMin)/log(logBase);
	let maxLog = log(freqMax)/log(logBase);
	let logInterval = (maxLog - minLog) / numBins;
	for (let i = 0; i <= numBins; i++) {
		bins.push(pow(logBase, minLog + i * logInterval));
	}
	return bins;
}

export function clampRange (value, low, high) {
    if (value<=low){
        value = low
    } else if (value>=high){
        value = high
    }
    return value;
}

// /* The map2() function supports the following easing types */
var LINEAR = 0;
var QUADRATIC = 1;
var CUBIC = 2;
var QUARTIC = 3;
var QUINTIC = 4;
var SINUSOIDAL = 5;
var EXPONENTIAL = 6;
var CIRCULAR = 7;
var SQRT = 8;

// /* When the easing is applied (in, out, or both) */
var EASE_IN = 0;
var EASE_OUT = 1;
var EASE_IN_OUT = 2;

const PI = 3.14159265359;
/*
 * A map() replacement that allows for specifying easing curves
 * with arbitrary exponents.
 *
 * value :   The value to map
 * start1:   The lower limit of the input range
 * stop1 :   The upper limit of the input range
 * start2:   The lower limit of the output range
 * stop2 :   The upper limit of the output range
 * type  :   The type of easing (see above)
 * when  :   One of EASE_IN, EASE_OUT, or EASE_IN_OUT
 */
export function map2(value, start1, stop1, start2, stop2, type, when) {
  let b = start2;
  let c = stop2 - start2;
  let t = value - start1;
  let d = stop1 - start1;
  let p = 0.5;
  switch (type) {
  case LINEAR:
    return c*t/d + b;
  case SQRT:
    if (when == EASE_IN) {
      t /= d;
      return c*Math.pow(t, p) + b;
    } else if (when == EASE_OUT) {
      t /= d;
      return c * (1 - Math.pow(1 - t, p)) + b;
    } else if (when == EASE_IN_OUT) {
      t /= d/2;
      if (t < 1) return c/2*Math.pow(t, p) + b;
      return c/2 * (2 - Math.pow(2 - t, p)) + b;
    }
    break;
  case QUADRATIC:
    if (when == EASE_IN) {
      t /= d;
      return c*t*t + b;
    } else if (when == EASE_OUT) {
      t /= d;
      return -c * t*(t-2) + b;
    } else if (when == EASE_IN_OUT) {
      t /= d/2;
      if (t < 1) return c/2*t*t + b;
      t--;
      return -c/2 * (t*(t-2) - 1) + b;
    }
    break;
  case CUBIC:
    if (when == EASE_IN) {
      t /= d;
      return c*t*t*t + b;
    } else if (when == EASE_OUT) {
      t /= d;
      t--;
      return c*(t*t*t + 1) + b;
    } else if (when == EASE_IN_OUT) {
      t /= d/2;
      if (t < 1) return c/2*t*t*t + b;
      t -= 2;
      return c/2*(t*t*t + 2) + b;
    }
    break;
  case QUARTIC:
    if (when == EASE_IN) {
      t /= d;
      return c*t*t*t*t + b;
    } else if (when == EASE_OUT) {
      t /= d;
      t--;
      return -c * (t*t*t*t - 1) + b;
    } else if (when == EASE_IN_OUT) {
      t /= d/2;
      if (t < 1) return c/2*t*t*t*t + b;
      t -= 2;
      return -c/2 * (t*t*t*t - 2) + b;
    }
    break;
  case QUINTIC:
    if (when == EASE_IN) {
      t /= d;
      return c*t*t*t*t*t + b;
    } else if (when == EASE_OUT) {
      t /= d;
      t--;
      return c*(t*t*t*t*t + 1) + b;
    } else if (when == EASE_IN_OUT) {
      t /= d/2;
      if (t < 1) return c/2*t*t*t*t*t + b;
      t -= 2;
      return c/2*(t*t*t*t*t + 2) + b;
    }
    break;
  case SINUSOIDAL:
    if (when == EASE_IN) {
      return -c * Math.cos(t/d * (PI/2)) + c + b;
    } else if (when == EASE_OUT) {
      return c * Math.sin(t/d * (PI/2)) + b;
    } else if (when == EASE_IN_OUT) {
      return -c/2 * (Math.cos(PI*t/d) - 1) + b;
    }
    break;
  case EXPONENTIAL:
    if (when == EASE_IN) {
      return c * Math.pow( 2, 10 * (t/d - 1) ) + b;
    } else if (when == EASE_OUT) {
      return c * ( -Math.pow( 2, -10 * t/d ) + 1 ) + b;
    } else if (when == EASE_IN_OUT) {
      t /= d/2;
      if (t < 1) return c/2 * Math.pow( 2, 10 * (t - 1) ) + b;
      t--;
      return c/2 * ( -Math.pow( 2, -10 * t) + 2 ) + b;
    }
    break;
  case CIRCULAR:
    if (when == EASE_IN) {
      t /= d;
      return -c * (Math.sqrt(1 - t*t) - 1) + b;
    } else if (when == EASE_OUT) {
      t /= d;
      t--;
      return c * Math.sqrt(1 - t*t) + b;
    } else if (when == EASE_IN_OUT) {
      t /= d/2;
      if (t < 1) return -c/2 * (Math.sqrt(1 - t*t) - 1) + b;
      t -= 2;
      return c/2 * (Math.sqrt(1 - t*t) + 1) + b;
    }
    break;
  };
  return 0;
}

/*
 * A map() replacement that allows for specifying easing curves
 * with arbitrary exponents.
 *
 * value :   The value to map
 * start1:   The lower limit of the input range
 * stop1 :   The upper limit of the input range
 * start2:   The lower limit of the output range
 * stop2 :   The upper limit of the output range
 * v     :   The exponent value (e.g., 0.5, 0.1, 0.3)
 * when  :   One of EASE_IN, EASE_OUT, or EASE_IN_OUT
 */
// export function map3(float value, float start1, float stop1, float start2, float stop2, float v, int when) {
//   float b = start2;
//   float c = stop2 - start2;
//   float t = value - start1;
//   float d = stop1 - start1;
//   float p = v;
//   float out = 0;
//   if (when == EASE_IN) {
//     t /= d;
//     out = c*pow(t, p) + b;
//   } else if (when == EASE_OUT) {
//     t /= d;
//     out = c * (1 - pow(1 - t, p)) + b;
//   } else if (when == EASE_IN_OUT) {
//     t /= d/2;
//     if (t < 1) return c/2*pow(t, p) + b;
//     out = c/2 * (2 - pow(2 - t, p)) + b;
//   }
//   return out;
// }
