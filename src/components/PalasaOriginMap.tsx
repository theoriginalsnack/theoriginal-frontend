import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

/** Exact geographic outline of Andhra Pradesh (with coastal islands) for Palasa origin storytelling. */
const ANDHRA_PRADESH_PATH =
  'M269.3 134.0L269.0 132.7L268.4 133.6L265.7 133.8L265.3 133.2L265.6 132.3L263.7 133.5L264.5 134.3L265.5 134.2L267.4 135.1L267.4 137.4L268.3 137.7L269.0 138.9L267.5 140.0L269.0 139.2L269.3 139.7L268.8 140.7L267.9 141.0L269.0 141.0L269.6 140.5L269.8 140.9L260.9 144.5L253.3 148.9L249.3 149.9L243.2 152.9L243.3 152.5L241.6 151.8L236.1 151.2L235.2 150.6L229.1 151.3L228.1 150.5L227.3 150.6L226.4 151.9L227.9 150.6L228.5 151.4L222.8 154.2L221.2 156.4L220.1 159.1L219.9 160.6L219.1 160.7L219.9 160.7L219.4 162.5L217.2 166.5L217.4 168.6L216.8 168.6L211.7 174.1L211.2 175.2L211.0 174.8L210.6 176.2L211.4 178.1L210.9 178.9L209.3 179.9L208.1 180.5L207.8 180.2L202.8 180.7L201.0 177.6L201.1 177.1L201.8 179.0L202.5 179.4L201.5 176.0L202.3 175.9L202.1 174.7L200.7 173.6L196.8 172.8L190.0 174.1L185.2 176.4L181.1 179.1L178.0 182.6L176.5 186.0L176.0 189.2L175.4 190.6L174.9 190.8L175.4 190.9L174.9 192.3L171.6 196.4L170.3 199.4L169.5 199.3L170.3 199.6L169.6 201.6L169.8 203.8L169.4 205.2L167.9 204.3L168.6 205.1L169.5 205.3L168.3 208.5L168.0 210.4L169.9 222.7L168.5 222.4L170.1 222.9L171.0 226.6L171.1 226.2L172.0 227.5L171.7 228.4L172.2 227.9L172.1 227.3L173.3 231.7L174.8 233.3L174.1 235.6L173.6 235.7L174.1 235.9L173.5 243.9L172.1 248.0L171.6 251.8L171.7 254.9L171.5 254.4L171.4 255.3L171.8 255.1L172.6 259.8L172.6 259.3L172.9 259.7L173.5 262.4L172.9 259.9L176.9 269.1L177.2 271.0L176.4 274.8L176.5 277.5L180.1 287.0L179.6 287.1L178.8 285.9L178.4 283.1L178.2 283.4L177.8 282.9L178.0 282.7L177.8 281.2L175.7 278.3L174.4 277.4L174.4 276.2L173.6 275.2L172.3 274.6L172.0 273.8L172.5 273.6L171.7 273.6L172.3 274.6L172.5 276.6L172.1 278.8L171.5 278.8L170.8 277.4L170.8 276.7L171.3 277.0L170.9 277.4L171.3 277.2L171.5 276.1L171.4 275.7L171.3 276.1L170.7 275.9L170.7 274.3L170.5 276.8L170.2 276.5L169.9 276.8L170.2 276.2L169.4 276.8L170.1 277.2L169.1 277.6L169.3 278.9L168.2 279.9L171.1 283.7L171.5 283.8L171.6 283.2L173.1 284.5L176.5 284.6L177.0 285.3L177.7 285.3L178.5 286.9L177.9 287.9L178.3 287.0L179.4 287.5L179.5 288.0L179.9 287.4L179.9 290.1L178.3 289.2L178.5 288.6L177.8 287.9L177.6 286.5L176.2 285.1L172.7 285.0L171.6 284.1L170.4 283.8L169.0 282.3L167.9 283.0L165.6 282.7L165.4 283.6L166.1 283.3L166.5 283.9L167.3 283.9L167.5 284.8L166.1 284.6L165.7 285.9L164.1 286.3L164.2 287.9L162.8 288.5L163.0 289.4L163.8 289.9L163.2 290.1L162.5 291.7L161.8 291.3L159.2 293.2L156.9 293.2L156.0 294.2L154.8 293.2L154.4 294.3L153.3 294.7L156.2 296.9L154.4 298.3L153.4 297.0L152.4 297.9L151.9 297.7L152.2 296.5L151.2 296.7L151.2 295.8L151.7 295.4L151.0 294.2L150.7 294.9L149.6 294.5L148.8 295.3L147.9 294.9L147.0 295.9L145.6 294.9L145.0 292.9L139.7 292.3L137.7 293.2L140.0 294.2L139.3 295.9L139.4 297.5L140.5 296.6L140.9 297.3L139.8 297.6L139.9 298.6L137.9 298.9L137.1 300.1L136.5 299.8L136.5 301.1L136.8 301.3L135.1 301.8L134.7 302.8L134.3 302.8L134.3 302.0L133.2 301.7L132.9 300.8L132.4 301.0L132.0 300.5L131.5 301.5L130.7 301.0L130.7 302.5L129.4 303.4L128.5 304.9L128.7 306.5L127.8 307.0L125.6 306.2L124.0 306.7L123.3 305.6L121.9 304.7L120.9 304.7L120.0 303.8L118.4 304.4L117.0 304.2L116.1 305.7L117.2 305.9L117.5 306.5L115.6 306.4L115.6 303.5L115.3 303.4L114.8 303.4L114.5 304.1L112.3 303.7L110.9 304.9L109.5 305.3L107.5 304.8L107.1 307.2L105.2 306.5L103.5 308.4L104.6 309.5L104.2 309.6L105.0 311.2L104.1 311.1L102.5 314.9L102.8 316.2L102.4 316.5L102.1 318.1L101.4 318.9L100.4 319.3L100.4 320.0L100.8 320.2L100.5 322.0L99.5 322.3L99.2 321.7L99.6 321.3L98.9 321.0L98.9 320.4L98.6 320.8L97.7 319.8L97.7 320.3L98.8 321.4L98.6 321.7L98.1 321.2L97.8 321.8L98.3 322.5L97.9 323.1L96.5 323.1L96.7 324.4L96.4 325.5L94.7 325.1L92.5 325.5L89.0 323.6L87.8 321.8L86.4 321.7L86.2 322.6L84.4 322.2L84.7 321.5L85.8 321.2L86.2 320.4L85.8 319.2L86.7 316.6L86.8 314.5L87.7 314.1L89.5 314.5L89.6 313.6L90.4 313.8L90.6 313.3L89.9 313.3L90.0 312.6L90.6 312.5L91.4 310.7L92.9 312.3L93.4 311.8L94.7 312.6L95.1 311.9L95.5 312.0L96.3 314.2L96.4 312.4L94.9 310.9L94.9 308.8L96.5 309.1L96.2 305.9L98.6 304.9L98.5 303.6L99.7 302.8L98.9 302.4L98.8 301.8L100.0 301.3L100.1 300.3L101.5 300.1L101.2 299.1L100.2 298.6L101.5 297.8L101.0 297.5L101.0 296.8L101.9 295.1L100.9 293.4L100.7 294.5L99.7 294.5L99.3 295.4L97.2 293.8L97.1 293.0L95.5 293.4L95.0 292.5L93.5 293.2L92.4 292.4L92.6 291.9L93.4 292.5L93.8 291.9L91.9 291.2L91.9 290.8L92.6 289.1L92.2 286.3L92.4 284.3L93.8 280.9L93.5 280.4L90.0 280.1L87.1 280.6L86.1 280.0L85.9 280.4L85.3 280.2L84.2 281.4L84.0 280.4L84.6 279.6L84.6 278.6L83.1 278.3L82.9 277.1L80.7 277.2L80.0 277.8L79.5 277.7L79.5 277.0L78.5 276.2L78.8 275.3L80.6 275.4L80.8 274.2L79.7 273.1L81.2 271.1L80.7 269.9L81.2 269.0L80.7 267.5L79.3 267.5L79.1 266.7L77.8 266.0L77.6 267.6L75.2 267.2L74.4 269.1L73.4 269.1L73.3 266.3L74.9 265.7L74.9 263.1L74.2 263.0L73.7 264.1L71.9 265.5L70.9 264.8L70.8 263.9L68.3 264.1L67.7 263.7L67.2 265.0L68.2 267.2L67.0 268.1L65.8 268.4L65.9 269.4L63.0 270.5L62.8 273.2L62.5 273.3L62.2 271.8L60.8 272.3L61.1 271.1L60.1 271.2L58.4 272.1L58.5 272.5L59.4 272.8L59.2 273.3L58.6 273.4L57.7 272.7L55.9 273.9L55.2 272.7L54.3 272.7L54.1 273.0L54.7 273.8L54.4 275.3L54.0 275.4L53.5 274.5L52.8 274.4L52.5 274.5L52.7 275.6L51.2 275.8L50.9 274.9L51.7 272.7L51.2 270.7L51.5 270.2L50.7 269.9L50.2 270.6L49.3 270.1L50.0 268.4L47.7 268.6L47.1 267.9L45.3 268.8L44.7 267.4L43.7 268.1L42.2 268.2L42.3 267.4L41.8 267.0L41.8 265.9L41.4 265.6L41.1 265.6L40.4 267.2L40.1 266.2L39.8 267.3L39.0 267.2L38.9 264.6L37.9 265.4L38.2 267.4L37.2 267.3L36.5 267.7L38.2 269.1L37.9 270.0L38.6 271.3L38.4 272.1L36.5 272.3L35.2 271.9L34.5 272.2L34.6 273.0L33.6 272.9L32.1 271.4L31.4 273.2L30.6 272.7L30.2 269.8L29.5 269.4L31.2 267.7L31.7 265.7L32.8 265.5L32.5 264.2L30.4 262.7L30.7 261.6L27.8 259.6L28.1 258.5L29.6 258.3L29.8 257.7L29.5 257.0L28.5 256.7L28.4 255.5L27.6 254.8L27.0 255.0L25.7 254.6L26.0 253.3L28.1 253.0L28.3 251.9L29.1 252.5L31.8 252.6L31.6 254.8L31.8 255.0L31.3 256.1L32.0 256.8L32.0 258.2L34.0 258.5L34.4 258.9L36.4 258.7L37.0 260.8L37.6 261.1L38.6 260.3L41.8 260.4L43.1 259.4L43.5 260.4L44.6 259.4L45.0 259.5L45.8 261.1L46.8 261.5L46.4 263.0L47.2 263.4L46.3 264.8L46.6 265.5L48.5 265.5L48.6 266.3L50.1 265.3L50.2 264.9L49.4 264.7L49.3 263.7L50.2 263.3L50.3 262.2L49.8 261.8L47.8 262.1L48.2 260.4L45.6 259.6L46.1 258.2L47.1 257.9L48.7 255.9L48.5 255.2L46.4 256.2L46.6 254.9L47.9 254.6L48.5 253.0L51.8 253.0L53.4 253.7L53.9 252.7L53.0 250.1L53.3 248.0L52.5 247.4L51.4 248.0L50.9 247.7L50.8 246.2L50.2 246.5L50.1 245.7L48.7 245.3L48.0 245.9L47.8 246.9L48.2 248.3L49.0 248.5L49.6 250.8L49.6 251.2L48.5 251.8L48.2 251.7L47.9 250.6L46.9 250.0L47.1 248.1L43.5 247.8L43.6 245.2L41.4 246.2L39.8 246.0L38.1 245.0L37.0 245.1L36.6 246.6L36.0 247.3L35.9 250.4L35.2 250.9L34.3 250.9L33.2 249.5L31.1 249.9L28.4 249.7L27.6 248.0L28.7 247.0L28.4 246.4L26.4 245.8L25.5 244.5L25.7 242.5L27.0 241.4L28.3 242.0L28.4 239.9L29.3 239.6L29.7 238.4L26.7 238.1L25.1 238.8L24.4 237.4L23.2 236.3L21.9 236.1L20.9 233.1L20.2 232.9L20.6 229.2L21.8 226.4L21.1 224.3L23.5 224.1L23.6 223.2L24.1 223.2L23.7 222.0L24.4 220.5L23.9 219.3L24.6 219.1L24.9 216.9L24.8 215.7L23.2 216.3L22.6 215.7L20.3 215.4L20.0 214.8L21.2 213.2L20.6 211.5L20.8 210.7L21.8 209.8L24.7 211.4L25.4 212.7L28.4 212.8L30.1 213.5L31.0 212.6L33.0 212.7L32.8 213.8L34.5 214.0L34.6 213.0L35.9 212.7L36.7 209.7L37.9 208.4L37.8 207.9L36.9 207.4L38.0 207.1L38.3 206.5L37.7 204.3L36.4 203.7L37.2 202.3L38.4 202.3L38.3 201.9L37.5 201.6L37.6 200.7L36.1 200.5L35.9 198.7L33.7 199.0L33.8 198.3L32.6 197.3L32.9 196.1L32.2 195.3L32.2 193.7L29.6 191.1L29.7 190.4L32.1 190.7L32.2 184.4L34.0 184.1L34.6 183.6L36.2 184.8L36.6 183.3L34.3 181.8L34.7 180.9L34.4 180.9L34.4 180.4L33.0 180.2L33.1 178.5L34.0 176.9L33.8 175.6L32.8 175.7L31.9 175.2L32.4 174.2L35.0 171.2L38.0 169.9L42.1 169.3L47.9 170.5L50.1 170.0L54.8 171.3L58.2 171.5L60.6 173.1L62.1 173.2L63.1 172.6L66.9 173.6L69.2 173.2L69.9 172.4L70.9 172.2L72.7 173.1L74.7 173.2L76.0 173.9L76.7 172.2L77.5 171.9L77.7 173.3L78.8 174.6L80.8 175.4L81.6 175.1L81.6 174.4L83.3 174.4L84.0 172.0L86.6 170.7L87.6 167.6L87.5 165.9L90.1 166.0L91.2 164.9L94.2 163.6L96.2 163.6L101.1 164.7L103.1 162.8L103.7 162.7L108.0 166.1L110.8 166.2L112.2 165.2L113.5 163.3L113.3 160.7L113.6 160.0L114.7 160.2L115.2 162.2L115.9 162.7L116.9 162.4L117.4 161.7L116.6 158.9L117.5 157.9L122.3 155.9L126.9 156.3L128.8 157.2L130.7 156.2L131.2 153.3L131.1 151.6L130.4 150.4L130.4 149.0L130.7 146.9L131.5 145.9L131.0 143.6L132.9 141.1L135.9 140.3L140.1 140.2L141.2 138.9L143.2 137.9L145.8 137.7L147.9 136.4L150.0 136.4L151.0 135.4L153.4 135.0L154.6 133.7L155.7 133.3L157.3 135.1L159.6 134.8L161.5 137.6L162.4 137.9L164.0 137.4L165.5 135.0L168.0 132.6L169.0 129.4L167.7 128.8L167.4 127.6L165.5 127.1L166.3 125.0L167.5 123.6L167.9 122.3L169.7 122.4L169.8 121.3L171.9 121.4L174.1 118.6L174.6 118.7L174.9 120.1L175.7 119.8L176.5 120.6L177.7 120.2L179.4 122.7L180.2 126.7L181.0 126.9L180.9 127.4L182.0 127.4L182.6 129.5L183.8 128.5L183.8 127.7L186.2 129.3L186.4 130.5L191.2 131.7L193.0 130.6L190.8 128.9L191.3 126.8L192.3 126.6L192.1 124.1L189.8 123.0L189.3 123.6L188.0 123.1L187.8 124.5L185.8 123.2L182.0 122.0L183.3 120.3L182.4 118.0L183.4 117.1L184.8 119.5L185.9 119.9L186.2 118.9L187.1 118.9L187.6 118.3L188.2 115.6L189.2 115.6L191.1 114.2L194.2 115.5L194.0 115.9L195.4 116.6L194.5 117.3L194.6 118.1L196.6 117.5L198.5 117.7L202.9 118.9L203.3 119.5L204.5 118.3L204.7 116.2L204.3 115.5L205.0 113.8L206.9 113.9L206.6 111.3L207.7 111.1L210.4 112.3L212.0 112.0L212.9 110.7L213.6 111.1L218.2 109.8L219.0 108.8L218.5 108.2L218.5 106.8L219.0 105.6L222.9 105.7L225.4 102.4L226.0 102.5L226.6 103.5L227.6 104.0L229.5 103.8L233.0 99.7L233.3 95.9L234.4 94.1L233.5 93.1L236.5 88.6L236.8 86.8L238.2 86.0L238.9 85.1L241.6 84.7L243.7 82.4L244.7 82.5L246.0 81.8L246.5 80.9L244.9 79.0L246.9 77.0L253.6 74.4L255.9 72.9L255.9 71.9L256.9 71.3L258.5 71.9L258.8 71.7L258.5 71.3L259.1 70.9L260.0 71.5L260.9 71.3L261.5 71.6L261.8 72.3L263.0 72.0L263.8 73.5L266.5 74.4L266.7 74.9L267.8 74.6L268.0 73.5L267.4 72.4L267.8 71.7L269.2 71.1L269.2 71.8L269.9 72.4L270.1 71.7L270.6 72.1L270.9 71.8L271.3 70.5L270.8 69.6L270.8 67.4L271.9 68.2L272.2 67.5L271.5 66.4L269.8 65.8L269.6 64.9L270.8 63.9L270.3 63.6L271.0 61.6L272.5 61.2L273.5 59.7L273.1 59.1L271.5 59.7L270.9 59.2L273.1 56.8L272.1 54.9L277.1 48.9L277.6 49.1L277.2 49.3L277.5 50.0L278.3 50.6L279.3 50.5L279.2 51.5L279.5 52.1L279.0 52.7L279.7 53.7L280.0 53.3L280.7 53.6L279.9 54.9L279.9 55.8L282.8 56.8L282.7 57.5L283.3 57.8L282.6 58.1L282.9 59.2L282.3 59.1L281.7 59.7L282.4 60.4L281.9 61.4L284.0 63.3L284.8 62.8L285.4 60.6L290.3 58.5L291.1 57.5L290.8 56.7L291.5 55.6L291.0 55.4L290.7 54.4L291.8 53.5L292.6 53.5L293.8 54.9L295.6 54.7L295.9 55.7L295.6 56.3L296.4 57.4L299.7 57.4L300.4 56.5L301.6 56.1L302.5 56.7L303.2 56.5L303.8 55.7L303.3 55.1L303.5 54.0L302.5 54.4L302.5 53.7L301.5 53.3L303.1 51.7L304.8 48.9L303.1 49.0L302.3 48.4L302.0 47.5L303.2 46.6L302.6 46.1L302.0 46.8L301.2 46.5L301.8 45.5L301.2 44.3L303.1 43.5L304.0 41.5L306.0 39.1L305.8 38.6L306.8 37.9L309.9 39.4L310.0 40.6L310.8 39.2L310.7 38.3L312.8 38.7L313.4 37.1L316.8 36.7L316.5 35.6L316.9 35.2L317.6 35.7L318.6 35.2L318.7 34.2L319.3 33.9L318.1 33.2L317.5 32.5L318.1 32.0L317.0 31.9L316.4 30.7L316.5 30.4L317.5 31.2L317.9 30.9L317.0 29.5L316.3 29.3L316.1 31.1L315.6 31.2L315.1 30.4L315.7 30.0L314.5 27.8L315.6 27.9L315.9 27.0L316.4 26.9L317.1 27.6L319.2 27.5L319.2 28.3L321.3 29.9L321.5 28.2L321.0 28.1L321.0 27.3L322.1 27.3L322.3 26.3L321.3 24.7L321.5 24.1L322.1 23.7L323.0 24.8L323.5 24.3L323.9 26.2L323.0 26.1L323.1 26.8L324.7 27.1L324.8 26.0L325.6 25.1L325.4 23.9L325.8 23.7L325.9 24.9L326.8 25.0L327.1 23.6L328.0 23.2L327.5 21.7L328.4 21.1L328.8 20.2L329.1 21.4L330.0 21.6L330.3 23.8L332.1 26.6L333.3 26.8L332.5 27.3L332.5 28.0L333.5 28.5L334.3 31.1L335.3 31.9L335.9 31.6L335.0 29.9L334.5 29.9L334.1 28.3L335.7 26.9L336.3 27.0L337.4 29.5L337.5 31.6L338.5 31.6L338.4 33.6L339.7 34.8L339.9 35.8L340.5 35.7L340.7 36.4L341.6 35.9L343.1 36.8L347.0 36.6L348.7 38.9L349.4 39.2L350.6 38.8L351.3 39.1L351.7 38.3L352.6 37.8L353.9 38.1L354.2 37.6L356.0 37.3L357.1 37.9L358.3 37.1L359.7 37.7L360.7 37.0L360.6 36.2L361.2 36.1L361.3 35.4L360.9 33.5L362.1 34.3L362.5 33.5L361.6 32.8L363.0 33.4L363.2 33.0L362.2 32.2L363.7 32.6L364.3 32.3L364.0 31.7L364.6 32.0L365.1 31.4L364.5 30.2L365.6 28.9L364.4 26.7L367.0 28.2L367.8 26.3L368.7 25.6L370.7 25.1L371.2 24.3L371.8 24.4L371.6 25.7L372.2 26.7L373.3 24.8L375.2 24.9L375.7 24.2L375.2 23.5L373.6 23.8L372.4 21.5L375.5 21.6L375.7 20.0L377.3 20.3L377.1 22.2L380.0 24.0L376.7 28.6L375.7 28.9L375.8 29.3L376.5 28.8L375.9 29.6L372.3 33.3L372.0 33.1L371.7 34.9L370.8 35.8L370.7 37.0L366.7 40.7L365.6 42.3L365.6 43.0L362.8 45.7L361.7 47.7L361.1 48.0L361.0 48.3L361.8 47.7L361.8 48.0L354.9 54.1L351.9 57.7L351.4 57.6L351.4 59.6L343.6 63.9L340.8 64.8L339.6 65.8L332.9 68.8L326.5 73.1L325.9 74.8L324.6 76.4L321.5 78.5L321.4 77.7L321.2 79.2L319.2 81.3L319.5 81.8L319.2 82.8L316.5 85.6L316.3 86.8L314.6 87.9L314.6 88.6L314.3 88.2L313.5 88.5L313.1 87.4L312.6 87.5L313.5 88.6L314.2 88.6L314.1 89.2L311.4 91.3L311.5 92.1L310.4 93.1L308.1 94.5L302.3 96.7L301.2 97.4L300.4 98.6L295.3 101.1L295.4 100.3L294.9 101.3L283.1 106.8L283.2 107.1L277.3 111.1L272.4 115.7L272.4 115.1L272.3 115.8L269.2 119.1L268.3 121.0L268.7 121.5L268.2 121.5L268.6 121.9L268.0 122.5L268.0 123.4L267.0 123.9L267.3 126.0L268.5 126.4L268.5 127.0L268.7 126.4L269.4 127.0L269.8 128.1L270.5 127.4L271.8 127.6L272.2 124.9L272.0 123.3L270.4 121.2L271.2 121.4L271.9 122.4L272.3 125.2L271.2 132.9L269.8 133.1L269.3 134.0ZM270.8 133.5L271.3 134.4L270.9 135.1L271.7 134.4L271.1 133.8L272.0 134.1L272.2 133.7L271.9 133.4L272.4 133.6L270.5 136.1L270.2 137.3L270.1 138.0L269.7 137.0L270.2 138.4L269.9 139.2L269.4 139.0L268.6 137.4L267.4 137.0L267.8 136.0L267.5 135.1L269.8 134.6L270.8 133.5ZM172.6 278.5L172.5 278.9L173.1 279.0L173.4 279.8L172.9 281.2L172.2 281.9L171.8 280.5L171.6 280.0L173.0 279.8L171.5 279.3L171.6 279.9L171.3 279.1L172.1 279.0L172.6 278.5Z';

const DISPATCH_ROUTE = 'M 364.2 42 C 402 94, 396 144, 348 178';

const GREETINGS = ['Hi!', 'From Palasa!', 'Fresh W180!', '100% Whole!'] as const;

/**
 * Scroll-choreographed Andhra Pradesh origin map (replays dynamically whenever scrolling back to #why):
 * 1) Unhurriedly draws the real Andhra Pradesh state border like an ink pen, then washes warm parchment land.
 * 2) Drops the Palasa Kasibugga origin pin with pulsing golden ripples.
 * 3) Draws a curved golden dispatch route dash-by-dash out from Palasa.
 * 4) Lands our miniature real THE ORIGINAL pouch while our little sloth peeks out looking straight
 *    at the visitor, actively waving his 3-claw paw and saying "Hi!".
 */
export default function PalasaOriginMap() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const waveTimer = useRef<number | null>(null);
  const isActiveRef = useRef(false);

  const [active, setActive] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [playKey, setPlayKey] = useState(0);
  const [greetIdx, setGreetIdx] = useState(0);
  const [waving, setWaving] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.2) {
            if (!isActiveRef.current) {
              isActiveRef.current = true;
              setPlayKey((k) => k + 1);
              setActive(true);
            }
          } else if (!entry.isIntersecting) {
            // Reset cleanly when fully off-screen so returning to this section replays dynamically!
            if (isActiveRef.current) {
              isActiveRef.current = false;
              setActive(false);
            }
          }
        }
      },
      { threshold: [0, 0.2] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (waveTimer.current !== null) window.clearTimeout(waveTimer.current);
    };
  }, []);

  const replay = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    isActiveRef.current = true;
    setActive(false);
    setPlayKey((k) => k + 1);
    requestAnimationFrame(() => setActive(true));
  };

  const sayHi = () => {
    setGreetIdx((i) => (i + 1) % GREETINGS.length);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setWaving(false);
    requestAnimationFrame(() => {
      setWaving(true);
      if (waveTimer.current !== null) window.clearTimeout(waveTimer.current);
      waveTimer.current = window.setTimeout(() => setWaving(false), 1200);
    });
  };

  const onPinKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      replay();
    }
  };

  const onSlothKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      sayHi();
    }
  };

  const greeting = GREETINGS[greetIdx];
  const bubbleW = Math.max(48, greeting.length * 6.8 + 20);
  const bubbleX = 269 - bubbleW / 2;

  return (
    <figure
      ref={wrapRef}
      className={`palasa-map${active ? ' is-active' : ''}${waving ? ' is-waving' : ''}`}
      data-parallax="0.035"
    >
      <svg
        key={playKey}
        viewBox="0 -14 498 370"
        role="img"
        aria-label="Map of Andhra Pradesh drawing slowly, pinning Palasa Kasibugga, and delivering The Original pouch with a waving sloth saying Hi"
      >
        <defs>
          <linearGradient id="pm-sloth-fur" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#CE905A" />
            <stop offset="60%" stopColor="#BA7A45" />
            <stop offset="100%" stopColor="#965A2E" />
          </linearGradient>
          <filter id="pm-pouch-shadow" x="-20%" y="-15%" width="140%" height="145%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#14212C" floodOpacity="0.24" />
          </filter>
          {/* Draws the dashed golden route progressively dash-by-dash from Palasa down to the pouch */}
          <mask id="pm-route-mask">
            <path
              className="pm-route-mask-line"
              d={DISPATCH_ROUTE}
              pathLength={1}
              fill="none"
              stroke="#ffffff"
              strokeWidth="10"
              strokeLinecap="round"
            />
          </mask>
        </defs>

        {/* Subtle cartographic coordinate guides intersecting on Palasa (364.2, 38.1) */}
        <g className="pm-grid" stroke="var(--navy-deep)" strokeWidth="0.8" strokeDasharray="3 5">
          <line x1="120" y1="6" x2="120" y2="338" />
          <line x1="242" y1="6" x2="242" y2="338" />
          <line x1="364.2" y1="6" x2="364.2" y2="338" />
          <line x1="12" y1="38.1" x2="486" y2="38.1" />
          <line x1="12" y1="150" x2="486" y2="150" />
          <line x1="12" y1="262" x2="486" y2="262" />
        </g>

        {/* 1. Real Andhra Pradesh parchment fill (washes in smoothly as the slow ink draw nears completion) */}
        <path className="pm-land-fill" d={ANDHRA_PRADESH_PATH} />

        {/* 1B. Real Andhra Pradesh ink outline drawing unhurriedly over 3.1s */}
        <path className="pm-land-stroke" d={ANDHRA_PRADESH_PATH} pathLength={1} />

        {/* 2. Expanding golden ripples radiating from Palasa (364.2, 38.1) */}
        <circle className="pm-ripple r1" cx="364.2" cy="38.1" r="7" />
        <circle className="pm-ripple r2" cx="364.2" cy="38.1" r="7" />

        {/* 3. Curved golden dispatch arc drawing dash-by-dash from Palasa -> miniature pouch */}
        <path className="pm-route-track" d={DISPATCH_ROUTE} mask="url(#pm-route-mask)" />
        {active && (
          <circle className="pm-route-pulse" r="4.2">
            <animateMotion dur="3.2s" begin="4.6s" repeatCount="indefinite" path={DISPATCH_ROUTE} />
          </circle>
        )}

        {/* 2B. Palasa Kasibugga origin pin (click to replay full map drawing) */}
        <g
          className="pm-pin-trigger"
          role="button"
          tabIndex={0}
          aria-label="Palasa Kasibugga origin pin — activate to replay map animation"
          onClick={replay}
          onKeyDown={onPinKeyDown}
        >
          <g className="pm-pin" transform="translate(-5.8,-1.9)">
            <g className="pm-pin-in">
              <path
                d="M370 40 C358 26 354 20 354 14 A16 16 0 1 1 386 14 C386 20 382 26 370 40 Z"
                fill="var(--navy-deep)"
                stroke="var(--gold)"
                strokeWidth="2.2"
              />
              <circle cx="370" cy="14" r="5.5" fill="var(--gold)" />
            </g>
          </g>
        </g>

        {/* Origin callout cleanly beside the Palasa pin */}
        <g className="pm-label">
          <text className="pm-label-title" x="387" y="17">
            Palasa Kasibugga
          </text>
        </g>

        {/* 4 & 5. Arriving miniature real THE ORIGINAL pouch + full-body waving sloth looking straight at you! */}
        <g
          className="pm-arrival-group"
          role="button"
          tabIndex={0}
          aria-label={`Say hi to The Original sloth (${greeting}) — click to wave`}
          onClick={sayHi}
          onKeyDown={onSlothKeyDown}
        >
          {/* Unified grounded shadow beneath sloth behind pack & real pouch in front */}
          <ellipse className="pm-pack-shadow" cx="332" cy="311" rx="74" ry="8" fill="var(--navy-deep)" />

          <g className="pm-pack-float">
            {/* Full-body adorable sitting Sloth stepping out from BEHIND the pack (zero overlap in front of pouch!) */}
            <g className="pm-sloth-peek">
              {/* Crisp minimal navy-and-gold speech bubble right above sloth's head */}
              <g className="pm-speech">
                <rect
                  x={bubbleX}
                  y="145"
                  width={bubbleW}
                  height="22"
                  rx="11"
                  fill="var(--navy-deep)"
                  stroke="var(--gold)"
                  strokeWidth="1.4"
                />
                <path d="M 264 166 L 269 173 L 274 166 Z" fill="var(--navy-deep)" />
                <text className="pm-speech-text" x="269" y="159.5" textAnchor="middle">
                  {greeting}
                </text>
              </g>

              {/* Connected waving LEFT ARM pivoting smoothly from left shoulder (250, 238) */}
              <g className="pm-sloth-wave">
                <path
                  d="M 250 245 C 238 242, 224 232, 222 216 C 221 208, 230 205, 235 211 C 238 220, 244 228, 254 232 Z"
                  fill="url(#pm-sloth-fur)"
                />
                <path
                  d="M 249 245 C 238 242, 224 232, 222 216 C 221 208, 230 205, 235 211 C 238 220, 244 228, 253 232"
                  fill="none"
                  stroke="var(--navy-deep)"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <g fill="none" strokeLinecap="round">
                  <path d="M 222 211 L 217 204" stroke="var(--navy-deep)" strokeWidth="3.8" />
                  <path d="M 222 211 L 217 204" stroke="#4C2E1B" strokeWidth="2" />
                  <path d="M 226 208 L 224 200" stroke="var(--navy-deep)" strokeWidth="3.8" />
                  <path d="M 226 208 L 224 200" stroke="#4C2E1B" strokeWidth="2" />
                  <path d="M 231 209 L 232 201" stroke="var(--navy-deep)" strokeWidth="3.8" />
                  <path d="M 231 209 L 232 201" stroke="#4C2E1B" strokeWidth="2" />
                </g>
              </g>

              {/* Chubby furry seated sloth torso + lighter belly + subtle fur tufts (right side tucks naturally behind pouch) */}
              <path
                d="M 244 294 C 236 274, 240 240, 252 226 C 260 218, 278 218, 286 226 C 298 240, 302 274, 294 294 C 288 306, 250 306, 244 294 Z"
                fill="url(#pm-sloth-fur)"
                stroke="var(--navy-deep)"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M 255 292 C 251 274, 256 244, 269 242 C 282 244, 287 274, 283 292 C 278 300, 260 300, 255 292 Z"
                fill="#DAA16D"
                opacity="0.7"
              />
              <g fill="none" stroke="#8E542B" strokeWidth="1.4" strokeLinecap="round" opacity="0.78">
                <path d="M 259.5 258 Q 263 261.5, 266.5 258" />
                <path d="M 271.5 264 Q 275 267.5, 278.5 264" />
                <path d="M 263.5 276 Q 267 279.5, 270.5 276" />
              </g>

              {/* Seated chubby legs & 3-claw sloth feet grounded behind/beside the pouch */}
              <path
                d="M 243 288 C 232 292, 230 305, 241 308 C 251 310, 261 306, 262 299 C 262 292, 253 286, 243 288 Z"
                fill="url(#pm-sloth-fur)"
                stroke="var(--navy-deep)"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M 295 288 C 304 292, 305 305, 295 308 C 286 310, 277 306, 276 299 C 276 292, 285 286, 295 288 Z"
                fill="url(#pm-sloth-fur)"
                stroke="var(--navy-deep)"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <g fill="none" stroke="#4C2E1B" strokeWidth="2.2" strokeLinecap="round">
                <path d="M 258 296 L 264 295" />
                <path d="M 259 300 L 265 300" />
                <path d="M 258 304 L 263 305" />
                <path d="M 280 296 L 274 295" />
                <path d="M 279 300 L 273 300" />
                <path d="M 280 304 L 275 305" />
              </g>

              {/* Fluffy sloth head completely clear beside the pouch & looking straight at the screen */}
              <g className="pm-sloth-head">
                <path
                  d="M 243 210 C 239 196, 248 182, 261 179 C 263 175, 268 175, 270 178 C 273 175, 278 177, 279 180 C 291 183, 298 196, 295 210 C 292 222, 282 228, 269 228 C 256 228, 246 222, 243 210 Z"
                  fill="url(#pm-sloth-fur)"
                  stroke="var(--navy-deep)"
                  strokeWidth="2.3"
                  strokeLinejoin="round"
                />
                <path
                  d="M 249 208 C 248 197, 257 190, 269 193 C 281 190, 290 197, 289 208 C 287 219, 279 223, 269 223 C 259 223, 251 219, 249 208 Z"
                  fill="#F6E4C6"
                />
                <ellipse cx="259" cy="205" rx="6.5" ry="4.75" transform="rotate(-10 259 205)" fill="#3E2416" />
                <ellipse cx="279" cy="205" rx="6.5" ry="4.75" transform="rotate(10 279 205)" fill="#3E2416" />

                <g className="pm-sloth-eyes">
                  <circle cx="259.5" cy="204.8" r="3.4" fill="#FFF9EE" stroke="var(--navy-deep)" strokeWidth="0.8" />
                  <circle cx="259.5" cy="204.8" r="1.9" fill="var(--navy-deep)" />
                  <circle cx="260.3" cy="203.9" r="0.8" fill="#FFFFFF" />

                  <circle cx="278.5" cy="204.8" r="3.4" fill="#FFF9EE" stroke="var(--navy-deep)" strokeWidth="0.8" />
                  <circle cx="278.5" cy="204.8" r="1.9" fill="var(--navy-deep)" />
                  <circle cx="279.3" cy="203.9" r="0.8" fill="#FFFFFF" />
                </g>

                <ellipse cx="269" cy="210" rx="3.6" ry="2.4" fill="#23140D" />
                <path
                  d="M 263 215.5 Q 269 220.5, 275 215.5"
                  fill="none"
                  stroke="var(--navy-deep)"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* Real miniature THE ORIGINAL pouch strictly IN FRONT (100% unobstructed!) */}
            <g className="pm-pack-enter">
              <image
                href="/assets/pouch-cutout.webp"
                x="302"
                y="174"
                width="92"
                height="132"
                preserveAspectRatio="xMidYMid meet"
                filter="url(#pm-pouch-shadow)"
              />
            </g>
          </g>

          {/* Grounding origin stamp centered under sloth + pouch */}
          <g className="pm-badge">
            <rect
              x="256"
              y="320"
              width="152"
              height="23"
              rx="11.5"
              fill="var(--navy-deep)"
              stroke="var(--gold)"
              strokeWidth="1.3"
            />
            <text className="pm-badge-text" x="332" y="335" textAnchor="middle">
              PACKED AT ORIGIN · PALASA
            </text>
          </g>
        </g>
      </svg>

      <figcaption className="pm-caption">
        <span>Palasa, Srikakulam, Andhra Pradesh</span>
      </figcaption>
    </figure>
  );
}
