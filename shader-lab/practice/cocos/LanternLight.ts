import { _decorator, Component, Material, Sprite, Vec3, Vec4 } from 'cc';

const { ccclass, property, requireComponent } = _decorator;

/** 第 9 课实验。仅处理正缩放、同平面绕 Z 轴旋转的独立 Sprite。 */
@ccclass('LanternLight')
@requireComponent(Sprite)
export class LanternLight extends Component {
    @property
    public lightDegrees = 135;

    @property
    public trackRotation = true;

    @property
    public useNormalTexture = false;

    @property
    public invertGreen = false;

    @property
    public debugNormal = false;

    private readonly right = new Vec3();
    private readonly light = new Vec4();
    private readonly options = new Vec4();
    private sprite: Sprite | null = null;
    private lastMaterial: Material | null = null;

    /** 材质由 Sprite 持有，脚本只记录本次启用期间的参数。 */
    protected onEnable(): void {
        this.sprite = this.getComponent(Sprite);
        this.lastMaterial = null;
    }

    /** 把场景光投影到精灵的切线和副切线，旋转后光源仍固定在世界中。 */
    protected lateUpdate(): void {
        const sprite = this.sprite;
        if (!sprite || !sprite.customMaterial) return;
        const material = sprite.getMaterialInstance(0);
        if (!material) return;

        const radians = this.lightDegrees * Math.PI / 180;
        const x = Math.cos(radians);
        const y = Math.sin(radians);
        let tx = x;
        let ty = y;
        if (this.trackRotation) {
            Vec3.transformQuat(this.right, Vec3.UNIT_X, this.node.worldRotation);
            const c = this.right.x;
            const s = this.right.y;
            tx = c * x + s * y;
            ty = -s * x + c * y;
        }

        const newInstance = this.lastMaterial !== material;
        if (newInstance || this.light.x !== tx || this.light.y !== ty) {
            this.light.set(tx, ty, 0.7, 0.25);
            material.setProperty('tangentLight', this.light);
        }
        const useMap = this.useNormalTexture ? 1 : 0;
        const sign = this.invertGreen ? -1 : 1;
        const inspect = this.debugNormal ? 1 : 0;
        const changed = this.options.x !== useMap || this.options.y !== sign || this.options.z !== inspect;
        if (newInstance || changed) {
            this.options.set(useMap, sign, inspect, 0);
            material.setProperty('options', this.options);
        }
        this.lastMaterial = material;
    }

    /** 停用时释放引用，实例的销毁仍由 Sprite 负责。 */
    protected onDisable(): void {
        this.lastMaterial = null;
        this.sprite = null;
    }
}
