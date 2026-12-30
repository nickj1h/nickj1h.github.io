import { _decorator, Component } from 'cc';

const { ccclass } = _decorator;

/**
 * 第 1 课实验组件。仅在个人测试场景使用。
 * 每次启用先预热 60 帧，再连续采集 240 个 update 间隔。
 * 输出是引擎提供的 dt，不能直接当作 GPU、脚本自身耗时或屏幕呈现间隔。
 */
@ccclass('LabFrameCapture')
export class LabFrameCapture extends Component {
    private readonly samples = new Float64Array(240);
    private warmup = 0;
    private count = 0;

    /** 再次启用时从头开始，避免把两次采集拼成一条记录。 */
    protected onEnable(): void {
        this.warmup = 60;
        this.count = 0;
    }

    /** 采集完成后只输出一次。中途出现异常值则中止本轮，避免悄悄丢帧。 */
    protected update(dt: number): void {
        if (this.warmup > 0) {
            this.warmup--;
            return;
        }
        const ms = dt * 1000;
        if (!Number.isFinite(ms) || ms <= 0 || ms > 60000) {
            this.enabled = false;
            console.warn('本轮采样中断。请检查暂停、切后台或时间缩放，重新启用组件后复测。');
            return;
        }

        this.samples[this.count] = ms;
        this.count++;
        if (this.count < this.samples.length) {
            return;
        }

        this.enabled = false;
        console.log(this.samples.join(','));
    }
}
