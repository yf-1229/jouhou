/**
 * 3Dアニメーション図解（three.js / WebGL）。
 *
 * - three.js はこのファイル内でのみ dynamic import する（解説パネルを開いて
 *   なおかつ「3D」タブを選んだときにだけ別チャンクが読み込まれる）
 * - prefers-reduced-motion ではアニメーションさせず静止画を1枚描く
 * - WebGL が使えない環境では通常の図解（SVG）に戻れる
 */
import { useEffect, useRef, useState, type FC, type ReactNode } from 'react'
import { Canvas, FigureFrame } from './parts'
import { useReducedMotion } from '@/lib/motion'
import styles from './figures.module.css'

type ThreeModule = typeof import('three')

export type ThreeSceneArgs = {
  THREE: ThreeModule
  scene: import('three').Scene
  camera: import('three').PerspectiveCamera
  reduced: boolean
}

/** 各シーンが返すハンドラ。t は経過秒 */
export type ThreeSceneHandle = {
  update: (t: number) => void
  dispose: () => void
  /** 画面下部に表示する数値・状況の読み上げ（毎フレーム呼ぶ。変わったときだけ反映される） */
  readout?: () => string
}

export type ThreeScene = (args: ThreeSceneArgs) => ThreeSceneHandle

const Figure3D: FC<{
  title: string
  label: string
  scene: ThreeScene
  note?: ReactNode
}> = ({ title, label, scene, note }) => {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const readRef = useRef<HTMLSpanElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const reduced = useReducedMotion()

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return

    let disposed = false
    let cleanup: (() => void) | void

    const run = async () => {
      let THREE: ThreeModule
      try {
        THREE = await import('three')
      } catch {
        if (!disposed) setState('error')
        return
      }
      if (disposed) return

      try {
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        const threeScene = new THREE.Scene()
        const width = Math.max(stage.clientWidth, 1)
        const height = Math.max(stage.clientHeight, 1)
        const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200)
        renderer.setSize(width, height)

        const handle = scene({ THREE, scene: threeScene, camera, reduced })
        const resize = () => {
          const w = Math.max(stage.clientWidth, 1)
          const h = Math.max(stage.clientHeight, 1)
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          renderer.setSize(w, h)
          renderer.render(threeScene, camera)
        }
        const observer = new ResizeObserver(resize)
        observer.observe(stage)

        const syncReadout = () => {
          if (!handle.readout) return
          const text = handle.readout()
          const el = readRef.current
          if (el && el.textContent !== text) el.textContent = text
        }

        if (reduced) {
          handle.update(0)
          syncReadout()
          renderer.render(threeScene, camera)
          cleanup = () => {
            observer.disconnect()
            handle.dispose()
            renderer.dispose()
          }
        } else {
          let frame = 0
          let running = false
          let onScreen = true
          let hidden = document.hidden
          let base = performance.now()
          let pausedAt = base
          const loop = (now: number) => {
            const t = (now - base) / 1000
            handle.update(t)
            syncReadout()
            renderer.render(threeScene, camera)
            frame = requestAnimationFrame(loop)
          }
          const stop = () => {
            if (running) {
              running = false
              cancelAnimationFrame(frame)
              pausedAt = performance.now()
            }
          }
          const startLoop = () => {
            // 「画面内 かつ タブ表示中」のときだけ再開する
            if (!running && !disposed && onScreen && !hidden) {
              running = true
              // 停止していた時間を差し引き、再開時に t が飛ばないようにする
              base += performance.now() - pausedAt
              frame = requestAnimationFrame(loop)
            }
          }
          // 画面外・非表示タブでは描画を止める（表示中の見た目・挙動は不変）
          const visibility = new IntersectionObserver(
            (entries) => {
              onScreen = entries.some((e) => e.isIntersecting)
              if (onScreen) startLoop()
              else stop()
            },
            { rootMargin: '100px' },
          )
          visibility.observe(stage)
          const onVisibility = () => {
            hidden = document.hidden
            if (hidden) stop()
            else startLoop()
          }
          document.addEventListener('visibilitychange', onVisibility)
          startLoop()
          cleanup = () => {
            stop()
            visibility.disconnect()
            document.removeEventListener('visibilitychange', onVisibility)
            observer.disconnect()
            handle.dispose()
            renderer.dispose()
          }
        }
        if (!disposed) setState('ready')
      } catch {
        if (!disposed) setState('error')
      }
    }
    void run()

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [scene, reduced])

  return (
    <FigureFrame
      title={title}
      badge="3D図解"
      status={state === 'loading' ? '読み込み中…' : state === 'error' ? '3D表示なし' : undefined}
    >
      <Canvas label={label}>
        <div ref={stageRef} className={styles.threeStage}>
          <canvas ref={canvasRef} className={styles.threeCanvas}>
            {/* WebGLが無効な環境向けの代替テキスト */}
            この図解は3Dアニメーションで表示します。利用できない場合は「図解」タブをご覧ください。
          </canvas>
          {state !== 'ready' && (
            <p className={styles.threeOverlay} role="status">
              {state === 'loading'
                ? '3Dアニメーションを読み込み中…'
                : 'この端末では3D表示を利用できません。「図解」タブをご覧ください。'}
            </p>
          )}
        </div>
      </Canvas>
      <p className={styles.threeRead}>
        <span ref={readRef} className={styles.threeReadVal} />
        {note}
      </p>
    </FigureFrame>
  )
}

/* --- q-net-1: 8ビットで作れる256通り（2進カウンタのキューブ・フィールド） --- */

const COLOR_OFF = 0xdadde3
const COLOR_ON = 0x007aff
const COLOR_CURRENT = 0xff9500

const scene256: ThreeScene = ({ THREE, scene, camera }) => {
  const grid = 16
  const spacing = 0.62
  const geometry = new THREE.BoxGeometry(0.44, 0.44, 0.44)
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const cubes = new THREE.InstancedMesh(geometry, material, grid * grid)
  const matrix = new THREE.Matrix4()
  const offset = (grid - 1) * spacing * 0.5
  const off = new THREE.Color(COLOR_OFF)
  const on = new THREE.Color(COLOR_ON)
  const current = new THREE.Color(COLOR_CURRENT)
  const scaleVec = new THREE.Vector3()
  const posVec = new THREE.Vector3()
  const quat = new THREE.Quaternion()

  for (let i = 0; i < grid * grid; i++) {
    posVec.set(
      (i % grid) * spacing - offset,
      0,
      Math.floor(i / grid) * spacing - offset,
    )
    matrix.compose(posVec, quat, scaleVec.set(1, 1, 1))
    cubes.setMatrixAt(i, matrix)
    cubes.setColorAt(i, off)
  }
  scene.add(cubes)

  camera.position.set(0, 11, 12)
  camera.lookAt(0, 0, 0)

  let lastValue = -1
  let value = 0

  const applyValue = (v: number) => {
    for (let i = 0; i < grid * grid; i++) {
      cubes.setColorAt(i, i <= v ? on : off)
    }
    cubes.instanceColor!.needsUpdate = true
    if (lastValue >= 0) {
      posVec.set(
        (lastValue % grid) * spacing - offset,
        0,
        Math.floor(lastValue / grid) * spacing - offset,
      )
      matrix.compose(posVec, quat, scaleVec.set(1, 1, 1))
      cubes.setMatrixAt(lastValue, matrix)
    }
    if (v >= 0 && v < grid * grid) {
      posVec.set((v % grid) * spacing - offset, 0.25, Math.floor(v / grid) * spacing - offset)
      matrix.compose(posVec, quat, scaleVec.set(1.45, 1.45, 1.45))
      cubes.setMatrixAt(v, matrix)
    }
    cubes.instanceMatrix.needsUpdate = true
    lastValue = v
  }

  const STEP = 0.045
  const CYCLE = grid * grid * STEP + 2

  return {
    update: (t) => {
      const phase = t % CYCLE
      value = phase < grid * grid * STEP ? Math.floor(phase / STEP) : grid * grid - 1
      const pulse = 1.3 + 0.2 * Math.sin(t * 8)
      if (value !== lastValue) {
        applyValue(value)
      } else if (value < grid * grid) {
        posVec.set((value % grid) * spacing - offset, 0.3, Math.floor(value / grid) * spacing - offset)
        matrix.compose(posVec, quat, scaleVec.set(pulse, pulse, pulse))
        cubes.setMatrixAt(value, matrix)
        cubes.setColorAt(value, current)
        cubes.instanceMatrix.needsUpdate = true
        if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true
      }
      const angle = t * 0.12
      camera.position.set(Math.sin(angle) * 13, 9.5, Math.cos(angle) * 13)
      camera.lookAt(0, 0, 0)
    },
    readout: () =>
      `${value}（2進 ${
        value
          .toString(2)
          .padStart(8, '0')
          .replace(/(.{4})/, '$1 ')
      }）／256通りめ`,
    dispose: () => {
      geometry.dispose()
      material.dispose()
    },
  }
}

/* --- q-net-11: パケット通信（複数の経路に分かれて送られ、順不同で届く） --- */

type Route = { points: import('three').Vector3[]; duration: number; delay: number }

const scenePackets: ThreeScene = ({ THREE, scene, camera }) => {
  const sender = new THREE.Vector3(-9, 0, 0)
  const routerA = new THREE.Vector3(-3, 2.6, -2)
  const routerB = new THREE.Vector3(-3, -2.6, 2)
  const receiver = new THREE.Vector3(9, 0, 0)

  const nodeGeo = new THREE.SphereGeometry(0.55, 24, 16)
  const routerGeo = new THREE.OctahedronGeometry(0.5)
  const senderMat = new THREE.MeshBasicMaterial({ color: COLOR_ON })
  const receiverMat = new THREE.MeshBasicMaterial({ color: 0x1c1c1e })
  const routerMat = new THREE.MeshBasicMaterial({ color: 0x8e8e93 })

  const senderMesh = new THREE.Mesh(nodeGeo, senderMat)
  senderMesh.position.copy(sender)
  const receiverMesh = new THREE.Mesh(nodeGeo, receiverMat)
  receiverMesh.position.copy(receiver)
  scene.add(senderMesh, receiverMesh)

  const routers = [routerA, routerB].map((p) => {
    const mesh = new THREE.Mesh(routerGeo, routerMat)
    mesh.position.copy(p)
    scene.add(mesh)
    return mesh
  })

  const lineMat = new THREE.LineBasicMaterial({ color: 0xc7ccd6 })
  const lines: import('three').Line[] = []
  for (const router of [routerA, routerB]) {
    const geo = new THREE.BufferGeometry().setFromPoints([sender, router, receiver])
    const line = new THREE.Line(geo, lineMat)
    lines.push(line)
    scene.add(line)
  }

  const packetColors = [COLOR_ON, 0x34c759, COLOR_CURRENT, 0xff3b30]
  const packetGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7)
  const packets = packetColors.map((color, index) => {
    const mesh = new THREE.Mesh(
      packetGeo,
      new THREE.MeshBasicMaterial({ color }),
    )
    mesh.visible = false
    scene.add(mesh)
    const route: Route =
      index % 2 === 0
        ? { points: [sender, routerA, receiver], duration: 2.6, delay: index * 0.25 }
        : { points: [sender, routerB, receiver], duration: 4.2, delay: index * 0.25 }
    return { mesh, route, index }
  })

  camera.position.set(0, 3.5, 16)
  camera.lookAt(0, 0, 0)

  const HOLD = 2.4
  const CYCLE = Math.max(...packets.map((p) => p.route.delay + p.route.duration)) + HOLD

  const arrived: boolean[] = packets.map(() => false)
  const tmp = new THREE.Vector3()

  const sampleRoute = (route: Route, s: number, out: import('three').Vector3) => {
    const seg = s * 2
    const a = Math.min(Math.floor(seg), 1)
    const local = seg - a
    out.copy(route.points[a]).lerp(route.points[a + 1], local)
  }

  return {
    update: (t) => {
      const phase = t % CYCLE
      for (const router of routers) router.rotation.y = t * 0.8
      packets.forEach(({ mesh, route, index }) => {
        const local = phase - route.delay
        if (local < 0 || local > route.duration + HOLD) {
          mesh.visible = false
          arrived[index] = false
          return
        }
        mesh.visible = true
        if (local <= route.duration) {
          sampleRoute(route, local / route.duration, tmp)
          mesh.position.copy(tmp)
          mesh.rotation.y = t * 2
          arrived[index] = false
        } else {
          /* 到着後は受信側で番号順に整列（再組み立て） */
          mesh.position.set(receiver.x - 1.6 + index * 1.05, receiver.y + 1.2, receiver.z)
          mesh.rotation.set(0, 0, 0)
          arrived[index] = true
        }
      })
    },
    readout: () => {
      const count = arrived.filter(Boolean).length
      const order = packets
        .filter(({ index }) => arrived[index])
        .sort(
          (a, b) =>
            a.route.delay + a.route.duration - (b.route.delay + b.route.duration),
        )
        .map((p) => p.index + 1)
        .join('→')
      return `到着 ${count}／4${order ? `（到着順: ${order}）` : ''}・最後は番号順に組み直す`
    },
    dispose: () => {
      nodeGeo.dispose()
      routerGeo.dispose()
      packetGeo.dispose()
      senderMat.dispose()
      receiverMat.dispose()
      routerMat.dispose()
      lineMat.dispose()
      for (const line of lines) line.geometry.dispose()
      for (const { mesh } of packets) (mesh.material as import('three').Material).dispose()
    },
  }
}

/* --- q-soc-18: 1画素はRGB3層の8ビットずつ（24ビット＝3バイト） --- */

const sceneRgbLayers: ThreeScene = ({ THREE, scene, camera }) => {
  const cols = 8
  const rows = 6
  const spacing = 0.62
  const geometry = new THREE.PlaneGeometry(0.54, 0.54)
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  const pixels = new THREE.InstancedMesh(geometry, material, cols * rows)
  const matrix = new THREE.Matrix4()
  const posVec = new THREE.Vector3()
  const quat = new THREE.Quaternion()
  const scaleVec = new THREE.Vector3(1, 1, 1)
  const color = new THREE.Color()
  const offsetX = -3.4

  for (let i = 0; i < cols * rows; i++) {
    posVec.set(
      offsetX + (i % cols) * spacing,
      (rows - 1) * spacing * 0.5 - Math.floor(i / cols) * spacing,
      0,
    )
    matrix.compose(posVec, quat, scaleVec)
    pixels.setMatrixAt(i, matrix)
    const h = (i * 37) % 360
    color.setHSL(h / 360, 0.55, 0.6)
    pixels.setColorAt(i, color)
  }
  scene.add(pixels)

  const layerColors = [0xff3b30, 0x34c759, 0x007aff]
  const layerGeo = new THREE.PlaneGeometry(2.1, 2.1)
  const layers = layerColors.map((c, i) => {
    const mesh = new THREE.Mesh(
      layerGeo,
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
    )
    mesh.position.set(3.4, 0.9, -i * 1.2)
    mesh.userData.baseZ = -i * 1.2
    mesh.userData.index = i
    scene.add(mesh)
    return mesh
  })

  camera.position.set(0, 1.2, 9.5)
  camera.lookAt(0, 0, 0)

  let readout = ''

  return {
    update: (t) => {
      const explode = (Math.sin(t * 0.9) + 1) / 2
      for (const layer of layers) {
        layer.position.z = layer.userData.baseZ - explode * 1.6 * layer.userData.index
        layer.rotation.y = Math.sin(t * 0.4) * 0.18
      }
      camera.position.x = Math.sin(t * 0.1) * 1.5
      camera.lookAt(0, 0, 0)
      readout =
        explode > 0.6
          ? '1画素をRGBの3層に分解したところ。各層が0〜255の8ビット'
          : '1画素 = 8ビット × 3色（R・G・B）= 24ビット = 3バイト'
    },
    readout: () => readout,
    dispose: () => {
      geometry.dispose()
      material.dispose()
      layerGeo.dispose()
      for (const layer of layers) (layer.material as import('three').Material).dispose()
    },
  }
}

/* --- 3Dアニメ図解のレジストリ（問題ID → シーン）。ここに足せばどの問題にも3D解説を紐付けられる --- */

export const THREE_FIGURES: Record<string, FC> = {
  'q-net-1': () => (
    <Figure3D
      title="3D図解: 8ビットのオン・オフの並びは256通り"
      label="8ビットのカウンタが0から255まで数え上げる様子。16×16＝256個のキューブが、対応する状態の数だけ光っていく"
      scene={scene256}
      note="1個のキューブが1通り。8ビットで0〜255の256通りになる。"
    />
  ),
  'q-net-11': () => (
    <Figure3D
      title="3D図解: データはパケットに分かれて別々の経路を通る"
      label="送信側から4つのパケットが2つの経路に分かれて送られ、到着順が前後しても受信側で番号順に組み直される"
      scene={scenePackets}
      note="経路ごとに速さが違うため到着順は前後する。失われたパケットだけを再送すればよい。"
    />
  ),
  'q-soc-18': () => (
    <Figure3D
      title="3D図解: 1画素はRGB3層の8ビットずつ"
      label="左が画像の画素の並び。右の大きな1画素を奥に引き離すと、赤・緑・青の3層に分解される"
      scene={sceneRgbLayers}
      note="1920×1080画素なら 1920 × 1080 × 3バイト ≒ 6MB。"
    />
  ),
}

export const THREE_FIGURE_IDS = Object.keys(THREE_FIGURES)
