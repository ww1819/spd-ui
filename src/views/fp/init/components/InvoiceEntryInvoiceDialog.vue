<template>
  <transition name="modal-fade">
    <div
      v-if="invoiceDialogVisible && !viewMode"
      class="invoice-supplement-mask"
      @click.self="closeInvoiceDialog"
    >
      <div class="invoice-supplement-panel" @click.stop>
        <div class="invoice-supplement-header">
          <div class="invoice-supplement-title">发票补录</div>
          <el-button size="small" class="invoice-supplement-close" @click="closeInvoiceDialog">关闭</el-button>
        </div>
        <div class="invoice-supplement-body">
          <el-form
            ref="invoiceForm"
            :model="invoiceForm"
            :rules="invoiceRules"
            label-width="80px"
            size="small"
            class="invoice-supplement-form"
          >
            <div class="form-fields-container list-query-panel">
              <el-form-item label="单号">
                <el-input v-model="invoiceForm.billNo" disabled class="apply-query-input apply-query-field" />
              </el-form-item>
              <el-form-item label="发票号" prop="invoiceNumber">
                <el-input
                  v-model="invoiceForm.invoiceNumber"
                  placeholder="发票号"
                  clearable
                  class="apply-query-input apply-query-field"
                />
              </el-form-item>
              <el-form-item label="发票金额" prop="invoiceAmount">
                <el-input
                  v-model="invoiceForm.invoiceAmount"
                  placeholder="发票金额"
                  type="number"
                  clearable
                  class="apply-query-input apply-query-field"
                />
              </el-form-item>
              <el-form-item label="发票日期" prop="invoiceTime">
                <el-date-picker
                  v-model="invoiceForm.invoiceTime"
                  type="date"
                  value-format="yyyy-MM-dd"
                  placeholder="请选择发票日期"
                  clearable
                  class="apply-query-date apply-query-field"
                  :append-to-body="false"
                  popper-class="invoice-supplement-datepicker"
                />
              </el-form-item>
            </div>
          </el-form>
          <div class="invoice-supplement-footer">
            <el-button size="small" icon="el-icon-close" class="spd-btn spd-btn--secondary" @click="closeInvoiceDialog">取 消</el-button>
            <el-button type="primary" size="small" icon="el-icon-check" class="spd-btn spd-btn--primary" @click="submitInvoiceForm">保 存</el-button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'

export default {
  name: 'InvoiceEntryInvoiceDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'InvoiceEntry')],
  inheritAttrs: false,
  methods: {
    closeInvoiceDialog() {
      this.invoiceDialogVisible = false
      this.viewMode = false
    }
  }
}
</script>

<style lang="scss">
/* 页内遮罩：只盖住主内容区，不挂 body、不盖侧栏 */
html body .app-container.invoice-entry-page .invoice-supplement-mask {
  position: absolute;
  left: -8px;
  right: -8px;
  top: -8px;
  bottom: -8px;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  background: rgba(15, 23, 42, 0.28);
  overflow: auto;
}

/* 独立面板类名，避开 local-modal-content 全铺规则 */
html body .app-container.invoice-entry-page .invoice-supplement-panel {
  width: 400px;
  max-width: calc(100% - 32px);
  height: auto;
  max-height: calc(100% - 48px);
  margin: 0;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.2);
  overflow: visible;
  box-sizing: border-box;
}

html body .app-container.invoice-entry-page .invoice-supplement-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  min-height: 40px;
  border-bottom: 1px solid #ebeef5;
  background: #ebeef5;
  border-radius: 8px 8px 0 0;
  flex-shrink: 0;
  box-sizing: border-box;
}

html body .app-container.invoice-entry-page .invoice-supplement-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
  padding-left: 8px;
}

html body .app-container.invoice-entry-page .invoice-supplement-close {
  border: none;
  background: transparent;
}

html body .app-container.invoice-entry-page .invoice-supplement-close:hover,
html body .app-container.invoice-entry-page .invoice-supplement-close:focus {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

html body .app-container.invoice-entry-page .invoice-supplement-body {
  padding: 16px 20px 18px;
  box-sizing: border-box;
}

html body .app-container.invoice-entry-page .invoice-supplement-footer {
  margin-top: 12px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
}

html body .app-container.invoice-entry-page .invoice-supplement-panel .apply-query-field,
html body .app-container.invoice-entry-page .invoice-supplement-panel .apply-query-input,
html body .app-container.invoice-entry-page .invoice-supplement-panel .el-date-editor.apply-query-date {
  width: 170px !important;
}

html body .app-container.invoice-entry-page .invoice-supplement-panel .el-form-item {
  margin-bottom: 12px;
}

html body .app-container.invoice-entry-page .invoice-supplement-panel .el-form-item:last-child {
  margin-bottom: 0;
}

html body .app-container.invoice-entry-page .invoice-supplement-panel .el-input__inner,
html body .app-container.invoice-entry-page .invoice-supplement-panel .el-date-editor.el-input .el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
  line-height: 32px !important;
}

/* 日期面板挂在弹窗内时，避免被裁切 */
html body .app-container.invoice-entry-page .invoice-supplement-panel .el-picker-panel,
.invoice-supplement-datepicker {
  z-index: 40 !important;
}
</style>
